// Runs the code of a module importing nothing else than fast-check. Not a real module: it would have to be bundled.
const AsyncFunction = (async () => {}).constructor;
const IMPORT = /^import (?:\* as )?fc from (['"])fast-check\1;?/m;

export const runModule = (code, fc, console) =>
  new AsyncFunction('fc', 'console', code.replace(IMPORT, ''))(fc, console);
