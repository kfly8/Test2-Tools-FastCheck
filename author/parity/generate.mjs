// Records what fast-check generates and how it shrinks. Usage: node generate.mjs <output directory>
import fs from 'node:fs';
import path from 'node:path';
import * as fc from 'fast-check';
import { canon, shorten } from './canon.mjs';
import { cases } from './cases.mjs';
import { scenarios } from './scenarios.mjs';

const SEEDS = [42, -1705, 2147483647];
const NUM_SAMPLES = 30;
const MAX_CALLS = 400; // shrinking can explore a lot of values, not needed to detect a difference
const identity = (v) => v;

export async function check(property, params) {
  let details;
  const collect = () => ({ onAllRunsComplete: (d) => { details = d; } });
  await fc.assert(property, { ...params, noDefaultPlugins: true, plugins: [...(params.plugins ?? []), collect] });
  return details;
}

// Without any context, the order of the keys is the only information that could differ
function sortKeys(value) {
  if (Array.isArray(value)) {
    const copy = value.slice();
    for (const index in copy) copy[index] = sortKeys(copy[index]);
    return copy;
  }
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map((k) => [k, sortKeys(value[k])]));
}

async function shrinkWith({ arb, view, ignoreRepeated }, isOk, params) {
  let last;
  let numCalls = 0;
  const details = await check(fc.property(arb, (value) => {
    if (++numCalls > MAX_CALLS) throw new fc.PreconditionFailure(true);
    const text = canon(view(value));
    if (isOk(text) || (ignoreRepeated && text === last)) return true;
    last = text;
    return false;
  }), params);
  return [details.numRuns, details.numShrinks, details.counterexamplePath, last === undefined ? null : shorten(last)];
}

const isOkByHash = (text) => fc.hash(text) % 3 !== 0;

async function record(name) {
  const options = 'generate' in cases[name] ? { arb: cases[name] } : cases[name];
  const { arb, view = identity, noExamples, ignoreRepeated = false } = options;
  const target = { arb, view, ignoreRepeated };
  const out = { ignore_repeated: ignoreRepeated ? 1 : 0, samples: {}, by_hash: {}, by_length: {}, from_example: [] };
  for (const seed of SEEDS) {
    const texts = [];
    const examples = [];
    await check(fc.property(arb, (value) => { texts.push(canon(view(value))); examples.push(value); }), { seed, numRuns: NUM_SAMPLES });
    out.samples[seed] = texts.map(shorten);
    out.by_hash[seed] = await shrinkWith(target, isOkByHash, { seed });
    const limit = Math.floor(Math.max(...texts.map((t) => t.length)) / 2);
    out.by_length[seed] = [limit, ...(await shrinkWith(target, (text) => text.length < limit, { seed }))];
    if (noExamples || seed !== SEEDS[0]) continue;
    for (const index of [2, 9, 17, 28]) {
      let isFirst = true;
      const isOk = (text) => (isFirst ? (isFirst = false) : isOkByHash(text));
      out.from_example.push([index, ...(await shrinkWith(target, isOk, { seed, examples: [[sortKeys(examples[index])]] }))]);
    }
  }
  return out;
}

const directory = process.argv[2];
const write = (name, data) => {
  const lines = Object.entries(data).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`);
  const text = `{\n${lines.join(',\n')}\n}\n`.replace(/[^\x00-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  fs.writeFileSync(path.join(directory, `${name}.json`), text);
};

const recorded = {};
for (const name of Object.keys(cases)) recorded[name] = await record(name);
write('arbitraries', recorded);

const outcomes = {};
for (const [name, run] of Object.entries(scenarios)) outcomes[name] = await run(check);
write('scenarios', outcomes);
