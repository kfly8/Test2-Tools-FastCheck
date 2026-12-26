// Gathers what a browser needs to run Perl: the interpreter, and the modules it does not embed.
// Requires Perl 5.42, whose core has Test2::V0, and Future. Usage: node scripts/assets.mjs
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const site = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const perl = process.env.PERL ?? 'perl';
const [version, core] = execFileSync(perl, ['-MConfig', '-e', 'print "$^V\\n$Config{privlibexp}"'], { encoding: 'utf8' }).split('\n');
if (!version.startsWith('v5.42.')) throw new Error(`Perl 5.42 is required, as embedded in zeroperl: ${perl} is ${version}`);

// Without any C. Future::AsyncAwait cannot be there: it is a plugin of the parser of Perl.
const future = path.dirname(execFileSync(perl, ['-e', 'require Future; print $INC{"Future.pm"}'], { encoding: 'utf8' }));

const files = {};

function add(from, to) {
  // Documentation is useless there. The line numbers do not change.
  files[to] = fs.readFileSync(from, 'utf8').replace(/^__END__\n[^]*/m, '__END__\n');
}

function addDirectory(from, to, isWanted = () => true) {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = `${to}/${entry.name}`;
    if (entry.isDirectory()) addDirectory(source, target, isWanted);
    else if (/\.p[lm]$/.test(entry.name) && isWanted(target)) add(source, target);
  }
}

addDirectory(`${core}/Test2`, '/lib/Test2', (name) => !name.includes('/Manual'));
addDirectory(`${core}/Test`, '/lib/Test', (name) => /^\/lib\/Test\/(More|Simple|Builder)\b/.test(name));
addDirectory(`${core}/unicore`, '/lib/unicore', (name) => !name.includes('/TestNorm'));
add(`${core}/Test2.pm`, '/lib/Test2.pm');
add(`${core}/Unicode/UCD.pm`, '/lib/Unicode/UCD.pm');
for (const name of ['Future.pm', 'Future/Exception.pm', 'Future/PP.pm']) add(path.join(future, name), `/lib/${name}`);
addDirectory(path.join(site, '../lib'), '/lib');
add(path.join(site, '../t/lib/ParityCanon.pm'), '/lib/ParityCanon.pm');
add(path.join(site, '../t/lib/ParityCases.pm'), '/lib/ParityCases.pm');
addDirectory(path.join(site, 'perl'), '/lib');

const output = path.join(site, 'public/perl');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

function write(name, content) {
  const compressed = zlib.gzipSync(content, { level: 9 });
  const hash = crypto.createHash('sha256').update(compressed).digest('hex').substring(0, 12);
  const file = `${name}-${hash}.bin`; // not .gz: some servers would announce it as an encoding
  fs.writeFileSync(path.join(output, file), compressed);
  return { file, size: compressed.length };
}

const assets = {
  interpreter: write('zeroperl', fs.readFileSync(path.join(site, 'node_modules/@6over3/zeroperl-ts/dist/esm/zeroperl.wasm'))),
  modules: write('modules', JSON.stringify(files)),
};
fs.writeFileSync(path.join(site, '.vitepress/theme/perl/assets.json'), `${JSON.stringify(assets, null, 2)}\n`);
// The documentation of the module, as Markdown in README.md, without what the site already tells
let isCode = false;
const reference = fs.readFileSync(path.join(site, '../README.md'), 'utf8')
  .replace(/^[^]*?(?=^# FUNCTIONS$)/m, '')
  .replace(/^# LICENSE$[^]*/m, '')
  .split('\n')
  .map((line) => {
    if (line.startsWith('```')) isCode = !isCode;
    return isCode ? line : line.replace(/^#/, '##').replace(/\\\\@/g, '\\@');
  })
  .join('\n');
const frontmatter = `---
editLink: false
lastUpdated: false
outline: [2, 3]
---`;

fs.writeFileSync(path.join(site, 'reference.md'), `${frontmatter}

# Reference

This is the documentation of the module, also available with \`perldoc Test2::Tools::FastCheck\`.

${reference}`);

fs.writeFileSync(path.join(site, 'ja/reference.md'), `${frontmatter}

# リファレンス {#reference}

このモジュールのリファレンスです。本文は英語です。\`perldoc Test2::Tools::FastCheck\` でも読めます。

${reference}`);

console.log(Object.keys(files).length, 'files', assets);
