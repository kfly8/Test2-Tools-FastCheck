// Reads the reports of both languages, to tell whether they went through the same steps
const patterns = {
  tests: /failed after (\d+) tests/,
  seed: /\bseed(?:: | => )(-?\d+)/,
  path: /\bpath(?:: | => )"([\d:]*)"/,
  shrinks: /Shrunk (\d+) time/,
};

export function readReport(output) {
  const entries = Object.entries(patterns).map(([name, pattern]) => [name, pattern.exec(output)?.[1]]);
  return entries.every(([, value]) => value !== undefined) ? Object.fromEntries(entries) : undefined;
}

export function compareOutputs(javascript, perl) {
  // fc->stringify writes Perl code, in which $ and @ have to be escaped
  if (javascript.trim() === perl.trim().replace(/\\([$@])/g, '$1')) return { isSame: true, text: 'Exactly the same output' };
  const [expected, got] = [readReport(javascript), readReport(perl)];
  if (!expected && !got) return { isSame: false, text: 'The outputs are different' };
  if (!expected || !got) return { isSame: false, text: `Only ${expected ? 'fast-check' : 'Perl'} found a counterexample` };
  const differences = Object.keys(patterns).filter((name) => expected[name] !== got[name]);
  if (differences.length) return { isSame: false, text: `Different: ${differences.join(', ')}` };
  return {
    isSame: true,
    text: `Same counterexample: found by run ${got.tests}, then shrunk ${got.shrinks} times along the same path`,
  };
}
