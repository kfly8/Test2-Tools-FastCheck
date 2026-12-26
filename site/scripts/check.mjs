// Executes the code of all the pages, the same way as a browser does. Usage: node scripts/check.mjs [filter]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import * as fc from 'fast-check';
import MarkdownIt from 'markdown-it';
import { parseInfo } from '../.vitepress/runnable-fences.mjs';
import { runModule } from '../.vitepress/theme/perl/javascript.js';
import { compareOutputs } from '../.vitepress/theme/perl/report.js';
import { runComparison, runSamples, runScript } from '../.vitepress/theme/perl/runtime.js';
import { loadRuntime, site } from './perl.mjs';

const filter = process.argv[2] ?? '';
const read = (file) => fs.readFileSync(path.join(site, file), 'utf8');
let numChecks = 0;
let numFailures = 0;

async function check(label, execute) {
  if (!label.includes(filter)) return;
  ++numChecks;
  const problem = await execute();
  if (!problem) return;
  ++numFailures;
  console.log(`not ok - ${label}\n${problem.replace(/^/gm, '    ')}`);
}

async function perl(action, code, options) {
  let output = '';
  const summary = await action(runtime, code, { ...options, onOutput: (text) => { output += text; } });
  return { ...summary, output };
}

async function checkScript(code, isFailing) {
  const { died, count, failed, output } = await perl(runScript, code);
  const isExpected = !died && (isFailing ? failed > 0 : failed === 0) && (count > 0 || output !== '');
  // No other warning than the ones of the tests
  if (isExpected && !/ at example\.t line \d+\.$/m.test(output.replace(/^\s*#.*$/gm, ''))) return undefined;
  return `expected to ${isFailing ? 'fail' : 'pass'}:\n${output}`;
}

async function checkSamples(code) {
  const { died, output } = await perl(runSamples, code, { seed: Math.floor(Math.random() * 2 ** 31) });
  return died || output === '' ? output : undefined;
}

const markdown = new MarkdownIt({ html: true });
// Forward slashes on Windows too
const pages = fs.globSync('**/*.md', { cwd: site, exclude: ['node_modules/**', 'public/**'] })
  .map((page) => page.replaceAll(path.sep, '/'));
const english = pages.filter((page) => !page.startsWith('ja/')).sort();
const japanese = pages.filter((page) => page.startsWith('ja/')).sort();
assert.deepEqual(japanese, english.map((page) => `ja/${page}`), 'Japanese pages must match the English pages');

function parsePage(file) {
  const source = read(file);
  const lines = source.split('\n');
  const tokens = markdown.parse(source, {});
  const blocks = tokens
    .filter(({ type }) => type === 'fence' || type === 'code_block')
    .map(({ map: [start, end] }) => lines.slice(start, end).join('\n'));
  const steps = [...source.matchAll(/<ShrinkingSteps\s+:steps="([^"]*)"/g)].map((match) => match[1]);
  const examples = [...source.matchAll(/<PlaygroundExample\s+file="([^"]*)"/g)].map((match) => match[1]);
  return { tokens, blocks, steps, examples };
}

const runtime = await loadRuntime();
for (const page of english) {
  const { tokens, blocks, steps, examples } = parsePage(page);
  const translation = parsePage(`ja/${page}`);
  assert.deepEqual(translation.blocks, blocks, `ja/${page}: code blocks differ`);
  assert.deepEqual(translation.examples, examples, `ja/${page}: playground examples differ`);
  assert.deepEqual(translation.steps, steps, `ja/${page}: shrinking steps differ`);

  for (const token of tokens) {
    const runnable = token.type === 'fence' && parseInfo(token.info);
    if (!runnable) continue;
    const isSamples = runnable.action === 'samples';
    await check(`${page}:${token.map[0] + 1}`, () =>
      isSamples ? checkSamples(token.content) : checkScript(token.content, runnable.isFailing));
  }
}

// The home page shows how its example gets reduced
await check('index.md: ShrinkingSteps', async () => {
  const [, code] = /```perl run fails\n(.*?)```/s.exec(read('index.md'));
  const [, steps] = /<ShrinkingSteps :steps="(.*?)"/.exec(read('index.md'));
  const { output } = await perl(runScript, code.replace(/seed => \d+/, '$&, verbose => 1'));
  const failures = [...output.matchAll(/^# - \[(.*)\]$/gm)].map(([, numbers]) => numbers);
  return `[${failures}]` === steps ? undefined : `displayed: ${steps}\nactual:    [${failures}]`;
});

const examples = JSON.parse(read('examples/index.json'));
for (const { file, fails } of examples.playground) {
  await check(`playground/${file}`, () => checkScript(read(`examples/playground/${file}`), fails));
}

async function javascript(code) {
  let output = '';
  const log = (text) => { output += `${text}\n`; };
  try {
    await runModule(code, fc, { log });
  } catch (error) {
    log(error.message);
  }
  return output;
}

for (const { name } of examples.sideBySide) {
  await check(`side-by-side/${name}`, async () => {
    const [original, port] = ['js', 'pl'].map((extension) => read(`examples/side-by-side/${name}.${extension}`));
    const [numLines, numPortLines] = [original, port].map((code) => code.split('\n').length);
    if (numLines !== numPortLines) return `${numLines} lines in JavaScript, ${numPortLines} in Perl: they are displayed side by side`;
    const expected = await javascript(original);
    const { output } = await perl(runScript, port, { javascriptStrings: true });
    const { isSame, text } = compareOutputs(expected, output);
    if (process.env.VERBOSE) console.log(`${text}\n${expected}\n${output}`);
    return isSame ? undefined : `${text}\n--- fast-check\n${expected}\n--- Perl\n${output}`;
  });
}

// author/parity is out of this directory, but its files import fast-check
const fastCheck = import.meta.resolve('fast-check');
registerHooks({
  resolve: (name, context, next) => (name === 'fast-check' ? { url: fastCheck, shortCircuit: true } : next(name, context)),
});
const { compareOne, isSameResult, targets } = await import('../.vitepress/theme/perl/compare.js');
const seed = Math.floor(Math.random() * 2 ** 31);
const got = new Map();
if ('compare'.includes(filter)) {
  await runComparison(runtime, targets, {
    seed, numRuns: 20, onOutput: console.log, onRecord: (record) => { got.set(record.name, record); },
  });
  for (const target of targets) {
    await check(`compare/${target.name}`, async () => {
      const [expected, result] = [await compareOne(target, seed, 20), got.get(target.name)];
      return isSameResult(expected, result) ? undefined : `seed ${seed}\n${JSON.stringify(expected)}\n${JSON.stringify(result)}`;
    });
  }
}

console.log(`${numChecks - numFailures} of ${numChecks} examples behave as expected`);
process.exit(numFailures || !numChecks ? 1 : 0);
