// Runs the code of a module importing nothing else than fast-check. Not a real module: it would have to be bundled.
const AsyncFunction = (async () => {}).constructor;
const IMPORT = /^[ \t]*import\s+(?:\*\s*as\s+)?fc\s+from\s*(['"])fast-check\1[ \t]*;?/m;

export const runModule = (code, fc, console) =>
  new AsyncFunction('fc', 'console', code.replace(IMPORT, ''))(fc, console);
