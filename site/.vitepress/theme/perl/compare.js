// Same as ../../../perl/Compare.pm, but for the original
import * as fc from 'fast-check';
import { canon } from '../../../../author/parity/canon.mjs';
import { cases } from '../../../../author/parity/cases.mjs';
import { check } from '../../../../author/parity/check.mjs';

const MAX_CALLS = 400;
const identity = (value) => value;

const normalize = (definition) => ('generate' in definition ? { arb: definition } : definition);

export const targets = Object.entries(cases).map(([name, definition]) => ({
  name,
  ignoreRepeated: normalize(definition).ignoreRepeated ?? false,
}));

export const isSameShrink = (expected, got) =>
  Object.keys(expected.shrunk).every((key) => expected.shrunk[key] === got.shrunk[key]);

export const isSameResult = (expected, got) =>
  !got.error && expected.samples.length === got.samples.length
  && expected.samples.every((text, i) => text === got.samples[i]) && isSameShrink(expected, got);

// What fast-check gives
export async function compareOne({ name, ignoreRepeated }, seed, numRuns) {
  const { arb, view = identity } = normalize(cases[name]);

  const samples = [];
  await check(fc.property(arb, (value) => { samples.push(canon(view(value))); }), { seed, numRuns });

  let last = null;
  let numCalls = 0;

  // Fails one time out of three, whatever the values are
  const property = fc.property(arb, (value) => {
    if (++numCalls > MAX_CALLS) throw new fc.PreconditionFailure(true);
    const text = canon(view(value));
    if (fc.hash(text) % 3 !== 0 || (ignoreRepeated && text === last)) return true;
    last = text;
    return false;
  });
  const details = await check(property, { seed });

  return {
    name,
    samples,
    shrunk: {
      num_runs: details.numRuns,
      num_shrinks: details.numShrinks,
      path: details.counterexamplePath,
      last,
    },
  };
}
