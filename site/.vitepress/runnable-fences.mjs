// ```perl run            a script that can be edited and executed, expected to pass
// ```perl run fails      the same, expected to fail
// ```perl samples        an expression returning an arbitrary, whose values get displayed
// scripts/check.mjs executes all of them.

export function parseInfo(info) {
  const [, action, outcome] = /^perl (run|samples)(?: (fails))?$/.exec(info.trim()) ?? [];
  return action && { action, isFailing: outcome === 'fails' };
}

export function runnableFences(md) {
  const { fence } = md.renderer.rules;
  md.renderer.rules.fence = (tokens, index, ...rest) => {
    const token = tokens[index];
    const runnable = parseInfo(token.info);
    if (!runnable) return fence(tokens, index, ...rest);

    token.info = 'perl';
    const code = encodeURIComponent(token.content.trimEnd()).replace(/'/g, '%27');
    return `<PerlExample action="${runnable.action}" encoded-code="${code}">${fence(tokens, index, ...rest)}</PerlExample>`;
  };
}
