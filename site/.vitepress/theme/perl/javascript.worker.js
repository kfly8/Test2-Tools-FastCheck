// Runs code based on fast-check, next to the one running Perl
import * as fc from 'fast-check';
import { compareOne } from './compare.js';

const print = (...values) =>
  self.postMessage({ output: `${values.map((v) => (typeof v === 'string' ? v : fc.stringify(v))).join(' ')}\n` });
const AsyncFunction = (async () => {}).constructor;

const actions = {
  async script(code) {
    try {
      await new AsyncFunction('fc', 'console', code)(fc, { log: print, error: print, warn: print });
      return { died: false };
    } catch (error) {
      print(String(error?.message ?? error));
      const cause = error?.cause;
      if (cause) print(`Got error: ${cause.message ?? cause}`);
      return { died: true };
    }
  },
  async comparison(targets, { seed, numRuns }) {
    for (const target of targets) {
      let record;
      try {
        record = await compareOne(target, seed, numRuns);
      } catch (error) {
        record = { name: target.name, error: String(error?.message ?? error) };
      }
      self.postMessage({ record });
    }
  },
};

self.onmessage = async ({ data: { action, input, options } }) => {
  try {
    self.postMessage({ done: true, summary: await actions[action](input, options) });
  } catch (error) {
    self.postMessage({ done: true, error: String(error?.message ?? error) });
  }
};
