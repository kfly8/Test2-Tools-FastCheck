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

export function compareOutputs(javascript, perl, t) {
  // fc->stringify writes Perl code, in which $ and @ have to be escaped
  if (javascript.trim() === perl.trim().replace(/\\([$@])/g, '$1')) return { isSame: true, text: t.identical };
  const [expected, got] = [readReport(javascript), readReport(perl)];
  if (!expected && !got) return { isSame: false, text: t.different };
  if (!expected || !got) {
    const language = expected ? 'fast-check' : 'Perl';
    return { isSame: false, text: t.only(language) };
  }
  const differences = Object.keys(patterns).filter((name) => expected[name] !== got[name]);
  if (differences.length) {
    return {
      isSame: false,
      text: t.differences(differences),
    };
  }
  return {
    isSame: true,
    text: t.same(got.tests, got.shrinks),
  };
}
