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

export function compareOutputs(javascript, perl, t = (english) => english) {
  // fc->stringify writes Perl code, in which $ and @ have to be escaped
  if (javascript.trim() === perl.trim().replace(/\\([$@])/g, '$1')) return { isSame: true, text: t('Exactly the same output', '出力が完全に一致しました') };
  const [expected, got] = [readReport(javascript), readReport(perl)];
  if (!expected && !got) return { isSame: false, text: t('The outputs are different', '出力が異なります') };
  if (!expected || !got) {
    const language = expected ? 'fast-check' : 'Perl';
    return { isSame: false, text: t(`Only ${language} found a counterexample`, `${language} だけが反例を見つけました`) };
  }
  const differences = Object.keys(patterns).filter((name) => expected[name] !== got[name]);
  if (differences.length) {
    const labels = { tests: '実行回数', seed: 'シード', path: '経路', shrinks: 'shrink の回数' };
    return {
      isSame: false,
      text: t(`Different: ${differences.join(', ')}`, `異なる項目：${differences.map((key) => labels[key]).join('、')}`),
    };
  }
  return {
    isSame: true,
    text: t(
      `Same counterexample: found by run ${got.tests}, then shrunk ${got.shrinks} times along the same path`,
      `${got.tests} 回目に失敗し、同じ経路で ${got.shrinks} 回 shrink して同じ反例にたどり着きました`,
    ),
  };
}
