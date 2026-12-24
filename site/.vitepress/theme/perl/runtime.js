// Runs Perl code in a fresh interpreter, either from a worker or from Node.js
import { MemoryFileSystem, ZeroPerl } from '@6over3/zeroperl-ts';

const MARK = '\x1e'; // starts the lines printed for us, see Playground::report
const { instantiate } = WebAssembly;

export function createRuntime(interpreter, modules) {
  // The package only knows how to fetch its file from a page, and compiles it each time.
  // Hand it the module compiled beforehand.
  globalThis.window ??= globalThis;
  globalThis.document ??= {};
  const fetch = async () => ({ arrayBuffer: async () => interpreter });
  WebAssembly.instantiate = async (source, imports) =>
    source === interpreter
      ? { module: interpreter, instance: await instantiate(interpreter, imports) }
      : instantiate(source, imports);

  return async function run(main, { files = {}, onOutput = () => {}, onRecord = () => {} } = {}) {
    const fileSystem = new MemoryFileSystem({ '/': '' });
    for (const [name, content] of Object.entries({ ...modules, ...files, '/main.pl': main })) {
      fileSystem.addFile(name, content);
    }

    // Records may be split over several writes
    const decoder = new TextDecoder();
    let pending = '';
    const flush = (isLast) => {
      const end = isLast ? pending.length : pending.lastIndexOf('\n') + 1;
      const lines = pending.substring(0, end).split(/(?<=\n)/);
      pending = pending.substring(end);
      let text = '';
      for (const line of lines) {
        const at = line.indexOf(MARK);
        if (at === -1) text += line;
        else {
          text += line.substring(0, at);
          onRecord(JSON.parse(line.substring(at + 1)));
        }
      }
      if (text) onOutput(text);
    };
    const write = (data) => {
      pending += typeof data === 'string' ? data : decoder.decode(data, { stream: true });
      flush(false);
    };

    const perl = await ZeroPerl.create({
      fileSystem, fetch, stdout: write, stderr: write, env: { PERL5LIB: '/lib' },
    });
    try {
      const result = await perl.runFile('/main.pl');
      perl.flush();
      flush(true);
      if (!result.success) onOutput(result.error ?? `Perl exited with ${result.exitCode}\n`);
      return result;
    } finally {
      try { perl.dispose(); } catch { /* already gone, for instance after exit() */ }
    }
  };
}

const quote = (text) => `'${text.replace(/['\\]/g, '\\$&')}'`;

// A test file, or any other script
export async function runScript(run, code, { onOutput, name = 'example.t', javascriptStrings = false } = {}) {
  let summary;
  const strings = javascriptStrings ? 'use Compare; Compare::use_strings_of_javascript();' : '';
  await run(`use Playground; ${strings} Playground::run('/example.t', ${quote(name)});`, {
    files: { '/example.t': `#line 1 "${name}"\n${code}` },
    onOutput,
    onRecord: (record) => { summary = record; },
  });
  return summary ?? { exited: true, count: 0, failed: 0 };
}

// What an expression generates
export async function runSamples(run, expression, { onOutput, seed, numValues = 8 } = {}) {
  const code = `use v5.36; use Test2::Tools::FastCheck; my $arb = do {
#line 1 "expression"
${expression}
}; say fc->stringify($_) for fc->sample($arb, seed => ${seed}, num_runs => ${numValues});`;
  return runScript(run, code, { onOutput, name: 'expression' });
}

// What the port gives for the arbitraries of author/parity, see compare.js
export async function runComparison(run, targets, { seed, numRuns, onOutput, onRecord }) {
  const list = targets.map(({ name, ignoreRepeated }) => `{ name => ${quote(name)}, ignore_repeated => ${ignoreRepeated ? 1 : 0} }`);
  const code = `use Compare; Compare::run(${seed}, ${numRuns}, [ ${list.join(', ')} ]);`;
  const { success, error } = await run(code, { onOutput, onRecord });
  if (!success) throw new Error(error);
}
