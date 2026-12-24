// Finds what is left to port from fast-check. Usage: node status.mjs [version]
//
// Writes report/report.md, the text of the issue, and report/report.json, what issue.mjs needs to file it.
// Everything is compared with the latest version of fast-check unless another one is given.
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { readApi } from './api.mjs';

const REPOSITORY = 'https://github.com/dubzzz/fast-check';
const SOURCES = 'packages/fast-check/src';
const MAX_LISTED = 40;
const MAX_CHANGELOG = 20_000; // the text of an issue is limited to 65536 characters

const here = import.meta.dirname;
const root = path.resolve(here, '../..');
const parity = path.join(root, 'author/parity');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const exec = promisify(execFile);
const run = async (command, args, cwd) => (await exec(command, args, { cwd, maxBuffer: 2 ** 28 })).stdout;

function compareVersions(a, b) {
  const [left, right] = [a, b].map((version) => version.split('-')[0].split('.').map(Number));
  const index = left.findIndex((number, i) => number !== right[i]);
  if (index !== -1) return left[index] - right[index];
  return Number(b.includes('-')) - Number(a.includes('-')); // 5.0.0-beta is before 5.0.0
}

async function install(version, directory) {
  fs.mkdirSync(directory, { recursive: true });
  for (const file of fs.readdirSync(parity).filter((name) => /\.(mjs|json)$/.test(name) && name !== 'package-lock.json')) {
    fs.copyFileSync(path.join(parity, file), path.join(directory, file));
  }
  await run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--save-exact', `fast-check@${version}`], directory);
  return directory;
}

function findAllMissing(api) {
  const output = execFileSync('perl', [path.join(here, 'missing.pl')], { input: JSON.stringify(api), encoding: 'utf8' });
  const { functions, constraints } = JSON.parse(output);
  return [...functions, ...constraints];
}

// What the port lacks, without what it lacks on purpose
function findMissing(api) {
  const notPorted = new Set(Object.values(readJson(path.join(here, 'not-ported.json'))).flat());
  return findAllMissing(api).filter((name) => !notPorted.has(name));
}

function flattenApi({ functions, classes }) {
  return [
    ...Object.entries(functions).flatMap(([name, constraints]) => [name, ...constraints.map((c) => `${name}.${c}`)]),
    ...Object.entries(classes).flatMap(([name, methods]) => methods.map((method) => `${name}#${method}`)),
  ];
}

// What the port still has, while fast-check does not anymore
function findRemoved(before, after) {
  const functionOf = (name) => name.split('.')[0];
  const remaining = new Set(flattenApi(after));
  const missing = new Set(findAllMissing(before));
  const removed = flattenApi(before)
    .filter((name) => !remaining.has(name) && !missing.has(name) && !missing.has(functionOf(name)))
    .sort();
  return removed.filter((name) => name === functionOf(name) || !removed.includes(functionOf(name)));
}

// The fixtures of the repository are what the port generates: the CI makes sure of it

async function findChangedValues(directory) {
  const output = path.join(directory, 'fixtures');
  fs.mkdirSync(output);
  await run('node', ['generate.mjs', output], directory);

  return Object.fromEntries(['arbitraries', 'scenarios', 'asynchronous'].map((kind) => {
    const before = readJson(path.join(root, 't/parity', `${kind}.json`));
    const after = readJson(path.join(output, `${kind}.json`));
    const names = Object.keys(before);
    const changed = names.filter((name) => JSON.stringify(before[name]) !== JSON.stringify(after[name]));
    return [kind, { total: names.length, changed }];
  }));
}

// The header of each module lists the files it comes from, such as src/arbitrary/{uuid,ulid}.ts

function expandBraces(pattern) {
  const braces = /\{([^{}]*)\}/.exec(pattern);
  if (!braces) return [pattern];
  const [before, after] = [pattern.slice(0, braces.index), pattern.slice(braces.index + braces[0].length)];
  return braces[1].split(',').flatMap((choice) => expandBraces(before + choice + after));
}

function readOrigins() {
  const library = path.join(root, 'lib');
  return fs.readdirSync(library, { recursive: true }).filter((file) => file.endsWith('.pm')).sort().flatMap((file) => {
    const header = fs.readFileSync(path.join(library, file), 'utf8').split('\n').slice(0, 20);
    const comments = header.filter((line) => line.startsWith('#')).join('\n');
    const patterns = (comments.match(/src\/[\w./{},*-]*?\.ts/g) ?? []).flatMap(expandBraces);
    return patterns.map((pattern) => ({
      module: `lib/${file}`,
      regex: new RegExp(`^${pattern.replaceAll('.', '\\.').replaceAll('*', '.*')}$`),
    }));
  });
}

async function readHistory(from, to, directory) {
  fs.mkdirSync(directory);
  const git = (...args) => run('git', args, directory);
  await git('init', '--quiet');
  // Only the names of the files are needed, their contents are fetched on demand
  await git('fetch', '--quiet', '--depth=1', '--filter=blob:none', REPOSITORY, 'tag', `v${from}`, 'tag', `v${to}`);
  await git('remote', 'add', 'origin', REPOSITORY);
  await git('config', 'remote.origin.promisor', 'true');

  const origins = readOrigins();
  const modules = new Map();
  const others = [];
  const diff = await git('diff', '--no-renames', '--name-only', `v${from}`, `v${to}`, '--', SOURCES);
  for (const file of diff.split('\n').filter((name) => /\.ts$/.test(name) && !/__test-helpers__|\.(spec|test)\./.test(name))) {
    const name = file.replace(/^packages\/fast-check\//, '');
    const found = new Set(origins.filter(({ regex }) => regex.test(name)).map(({ module }) => module));
    for (const module of found) modules.set(module, [...(modules.get(module) ?? []), name]);
    if (found.size === 0) others.push(name);
  }

  const sections = (await git('show', `v${to}:packages/fast-check/CHANGELOG.md`)).split(/^(?=# \d)/m).filter((section) => {
    const version = /^# (\d+\.\d+\.\d+\S*)/.exec(section)?.[1];
    return version && compareVersions(version, from) > 0 && compareVersions(version, to) <= 0;
  });
  return { modules, others, changelog: sections.join('') };
}

// Copied as it is, the changelog would notify people, and add a link to this issue in each pull request of fast-check
function quoteChangelog(text) {
  const lines = text.split('\n').filter((line) => !/^- .*\) (CI|Clean|Doc|Lint|Move|Refactor|Script|Test|Typo): /.test(line));
  const quoted = lines.join('\n')
    .replaceAll('https://github.com/', 'https://redirect.github.com/')
    .replace(/@(?=\w)/g, '@\u200b')
    .replace(/^#/gm, '###')
    .replace(/<\/?details>/g, '')
    .replace(/^#{4} .*\n\s*(?=#|(?![\s\S]))/gm, ''); // nothing left below this title
  return quoted.length > MAX_CHANGELOG ? `${quoted.slice(0, quoted.lastIndexOf('\n', MAX_CHANGELOG))}\n\n(truncated)` : quoted;
}

const list = (names) => {
  const lines = names.slice(0, MAX_LISTED).map((name) => `- \`${name}\``);
  if (names.length > MAX_LISTED) lines.push(`- and ${names.length - MAX_LISTED} more`);
  return lines.join('\n');
};

function describe({ ported, target, missing, removed, values, history, problems }) {
  const isNew = target !== ported;
  const parts = [isNew
    ? `This repository is a port of fast-check v${ported}, and v${target} is available ([release](https://redirect.github.com/dubzzz/fast-check/releases/tag/v${target}), [changes](https://redirect.github.com/dubzzz/fast-check/compare/v${ported}...v${target})).`
    : `This repository is a port of fast-check v${ported}.`];

  if (problems.length > 0) {
    parts.push('## Could not be compared', problems.map(({ label, message }) => `- ${label}: \`${message}\``).join('\n'));
  }
  if (missing) {
    parts.push('## Missing from the port', missing.length > 0
      ? `${list(missing)}\n\nWhat makes no sense in Perl goes to \`author/upstream/not-ported.json\`.`
      : 'Nothing: all the functions, the constraints and the methods are there, except the ones not ported on purpose.');
  }
  if (removed?.length > 0) parts.push('## Removed from fast-check', list(removed));
  if (values) {
    const { arbitraries, scenarios, asynchronous } = values;
    const executions = [...scenarios.changed, ...asynchronous.changed];
    parts.push('## Values', `Given the same seeds, ${arbitraries.changed.length} of the ${arbitraries.total} arbitraries and ${executions.length} of the ${scenarios.total + asynchronous.total} executions of \`t/parity\` give different results.`);
    if (arbitraries.changed.length > 0) parts.push(list(arbitraries.changed));
    if (executions.length > 0) parts.push('Executions:', list(executions));
  }
  if (history) {
    const rows = [...history.modules].sort().map(([module, files]) => `| \`${module}\` | ${files.map((file) => `\`${file}\``).join('<br>')} |`);
    parts.push('## Changed sources');
    if (rows.length > 0) parts.push(['| Module | Comes from |', '| --- | --- |', ...rows].join('\n'));
    if (history.others.length > 0) parts.push('Not mentioned by any module:', list(history.others));
    if (rows.length + history.others.length === 0) parts.push('None, tests excluded.');
    if (history.changelog) parts.push(`<details><summary>Changelog</summary>\n\n${quoteChangelog(history.changelog)}\n</details>`);
  }

  if (isNew) parts.push('The steps are in `PORTING.md`, "Moving to another version of fast-check".');
  return parts.join('\n\n');
}

const ported = readJson(path.join(parity, 'package.json')).dependencies['fast-check'];
const requested = process.argv[2] || (await run('npm', ['view', 'fast-check@latest', 'version'])).trim();
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(requested)) throw new Error(`Not a version: ${requested}`);
if (compareVersions(requested, ported) < 0) throw new Error(`v${requested} is older than v${ported}, the one already ported`);

const target = requested;
const isNew = target !== ported;
const problems = [];
const attempt = async (label, action) => {
  try {
    return await action();
  } catch (error) {
    // Something new in fast-check can break the comparison: that is worth an issue. Otherwise, this is a bug here.
    if (!isNew) throw error;
    const message = (error.stderr || error.message).trim().split('\n').find((line) => /\w*Error\b|Cannot|does not/.test(line)) ?? error.message;
    problems.push({ label, message: message.replaceAll('`', "'").slice(0, 300) });
    return undefined;
  }
};

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'fast-check-status-'));
let status;
try {
  const [after, before] = await Promise.all([target, ...(isNew ? [ported] : [])].map((v) => install(v, path.join(temporary, v))));
  const api = await attempt('the API', () => readApi(after));
  const [missing, removed, values, history] = await Promise.all([
    api && attempt('the API of the port', () => findMissing(api)),
    api && before && attempt('the previous API', () => findRemoved(readApi(before), api)),
    isNew ? attempt('the values', () => findChangedValues(after)) : undefined,
    isNew ? attempt('the sources', () => readHistory(ported, target, path.join(temporary, 'git'))) : undefined,
  ]);
  status = { ported, target, missing, removed, values, history, problems };
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}

const body = describe(status);
const report = {
  version: target,
  isTodo: isNew || status.missing.length > 0,
  title: isNew ? `Port fast-check v${target}` : `Missing from the port of fast-check v${target}`,
  digest: createHash('sha256').update(body).digest('hex').slice(0, 12),
};

const output = path.join(here, 'report');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'report.md'), `${body}\n`);
fs.writeFileSync(path.join(output, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `todo=${report.isTodo}\n`);
console.log(`# ${report.isTodo ? report.title : 'Nothing left to port'}\n\n${body}`);
