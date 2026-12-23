// One-to-one with t/lib/ParityScenarios.pm: behaviours of the runner
import * as fc from 'fast-check';
import { canon, shorten } from './canon.mjs';

const text = (value) => shorten(canon(value));
const tree = (trees) => trees.map((t) => [t.status, text(t.value), tree(t.children)]);
const summary = (d) => [
  d.failed ? 1 : 0, d.interrupted ? 1 : 0, d.numRuns, d.numSkips, d.numShrinks, d.seed, d.counterexamplePath,
  d.counterexample === null ? null : text(d.counterexample), d.failures.map(text), tree(d.executionSummary),
];
const isSmall = (a, b) => a + b < 1000;
const pair = () => [fc.nat(), fc.nat()];

class Push {
  constructor(value) { this.value = value; }
  check(model) { return model.length < 6; }
  run(model, real) {
    model.push(this.value);
    if (real.length < 3) real.push(this.value); // the bug: limited to three items
    if (real.length !== model.length) throw new Error('mismatch');
  }
  toString() { return `push(${this.value})`; }
}
class Pop {
  check(model) { return model.length > 0; }
  run(model, real) { if (model.pop() !== real.pop()) throw new Error('mismatch'); }
  toString() { return 'pop'; }
}
const commandArbs = () => [fc.nat(99).map((n) => new Push(n)), fc.constant(new Pop())];
const runCommands = async (check, constraints, params) => {
  let printed = null;
  const d = await check(fc.property(fc.commands(commandArbs(), constraints), (commands) => {
    try {
      fc.modelRun(() => ({ model: [], real: [] }), commands);
    } catch (err) {
      printed = String(commands).replace(/ \/\*.*/, '');
      throw err;
    }
  }), params);
  const replay = /replayPath="(.*)"/.exec(String(d.counterexample?.[0]));
  return [d.failed ? 1 : 0, d.numRuns, d.numShrinks, d.counterexamplePath, printed, replay && replay[1]];
};

export const scenarios = {
  success: async (check) => summary(await check(fc.property(fc.nat(), () => true), { seed: 1, numRuns: 12, verbose: 2 })),
  failure: async (check) => summary(await check(fc.property(...pair(), isSmall), { seed: 7, verbose: 2 })),
  verbose_1: async (check) => summary(await check(fc.property(...pair(), isSmall), { seed: 7, verbose: 1 })),
  pre: async (check) => summary(await check(
    fc.property(...pair(), (a, b) => { fc.pre(a % 2 === 0); return isSmall(a, b); }), { seed: 5, verbose: 2 })),
  too_many_skips: async (check) => summary(await check(
    fc.property(fc.nat(), () => { fc.pre(false); }), { seed: 5, numRuns: 3, maxSkipsPerRun: 2 })),
  end_on_failure: async (check) => summary(await check(fc.property(...pair(), isSmall), { seed: 7, endOnFailure: true })),
  path: async (check) => {
    const { counterexamplePath } = await check(fc.property(...pair(), isSmall), { seed: 7 });
    const paths = [counterexamplePath, counterexamplePath.split(':').slice(0, 3).join(':'), '3', '0:0'];
    const out = [];
    for (const path of paths) out.push(summary(await check(fc.property(...pair(), isSmall), { seed: 7, path, endOnFailure: path !== '3' })));
    return out;
  },
  examples: async (check) => {
    const examples = [[1, 2], [500, 400], [5000, 3], [7, 90000]];
    const out = [summary(await check(fc.property(...pair(), isSmall), { seed: 7, examples, verbose: 2 }))];
    out.push(summary(await check(fc.property(...pair(), isSmall), { seed: 7, examples, path: '3' })));
    out.push(summary(await check(fc.property(...pair(), () => true), { seed: 7, examples, numRuns: 6, verbose: 2 })));
    return out;
  },
  examples_unmappers: async (check) => summary(await check(
    fc.property(
      fc.nat(), fc.nat().map((v) => String(v)), fc.nat().map((v) => String(v), (v) => Number(v)), fc.nat().filter((v) => v % 2 === 0),
      (a, b, c, d) => a + Number(b) + Number(c) + d < 30,
    ),
    { seed: 42, verbose: 2, examples: [[1, '2', '3', 4], [5, '6', '7', 8], [9, '10', '11', 12]] })),
  seeds: async () => {
    const out = {};
    for (const seed of [0, 0.5, -0.25, 1e-10, 4294967301, 2 ** 40 + 3, -4294967296, 1e300, 12345.678]) {
      let used;
      const spy = () => ({ onAllRunsComplete: (d) => { used = d.seed; } });
      const values = await fc.sample(fc.integer(), { seed, numRuns: 3, plugins: [spy] });
      out[String(seed)] = [used, values];
    }
    return out;
  },
  unbiased: async () => (await fc.sample(fc.array(fc.integer()), { seed: 3, numRuns: 20, plugins: [fc.unbiased()] })).map(text),
  skip_equal_values: async (check) => summary(await check(
    fc.property(fc.nat(6), () => true), { seed: 3, numRuns: 7, verbose: 2, plugins: [fc.skipEqualValues()] })),
  ignore_equal_values: async (check) => {
    let numCalls = 0;
    const d = await check(fc.property(fc.nat(6), () => { ++numCalls; }), { seed: 3, numRuns: 50, plugins: [fc.ignoreEqualValues()] });
    return [numCalls, summary(d)];
  },
  life_cycle: async (check) => {
    const log = [];
    const say = (s) => () => { log.push(s); };
    await check(fc.property(fc.nat(9), say('run')), {
      seed: 3, numRuns: 2,
      plugins: [
        fc.beforeEach(() => { log.push('b1'); return say('t1'); }), fc.afterEach(say('a1')),
        fc.beforeEach(() => { log.push('b2'); return say('t2'); }), fc.unbiased(),
        fc.afterEach(say('a2')), fc.beforeEach(say('b3')),
      ],
    });
    return log;
  },
  statistics: async () => {
    const s = await fc.statistics(fc.nat(100), fc.nat(9), (a, b) => (a < 10 ? ['small', `b${b % 2}`] : 'large'), { seed: 11, numRuns: 500 });
    const lines = [];
    fc.logStatistics(s, (line) => lines.push(line));
    return [Object.fromEntries(s.counts), s.numValues, lines];
  },
  sample_property: async () => (await fc.sample(
    fc.property(fc.nat(9), (n) => { fc.pre(n % 2 === 0); return true; }), { seed: 11, numRuns: 5 })).map(text),
  base_size: async () => {
    const out = {};
    for (const baseSize of ['xsmall', 'small', 'medium', 'large']) {
      fc.configureGlobal({ baseSize });
      out[baseSize] = (await fc.sample(fc.array(fc.nat(9)), { seed: 9, numRuns: 5 })).map(text);
    }
    fc.configureGlobal({ defaultSizeToMaxWhenMaxSpecified: true });
    out.max = (await fc.sample(fc.array(fc.nat(9), { maxLength: 50 }), { seed: 9, numRuns: 5 })).map(text);
    fc.resetConfigureGlobal();
    return out;
  },
  commands: async (check) => {
    const out = [];
    for (const seed of [42, 1, 2, 3, 4]) out.push(await runCommands(check, {}, { seed }));
    out.push(await runCommands(check, { maxCommands: 40, size: 'max' }, { seed: 42 }));
    return out;
  },
  commands_replay: async (check) => {
    const [, , , path, , replayPath] = await runCommands(check, {}, { seed: 42 });
    return [path, replayPath, await runCommands(check, { replayPath }, { seed: 42, path, endOnFailure: true })];
  },
  hash: async () => ['', 'a', 'hello world', '\u{1f431}é\u0000', 'x'.repeat(300)].map((s) => fc.hash(s)),
};
