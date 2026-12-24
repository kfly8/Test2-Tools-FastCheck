// One-to-one with t/lib/asynchronous.pl: in which order the scheduler releases the tasks, and what comes out of it
import * as fc from 'fast-check';
import { shorten } from './canon.mjs';

const NUM_RUNS = 40;
const later = () => new Promise((resolve) => { setTimeout(resolve, 0); });

const describeTask = ({ taskId, schedulingType, label, status, outputValue, metadata }) =>
  `${taskId} ${schedulingType} ${label} ${status} ${outputValue ?? '-'} ${metadata ?? '-'}`;

const describe = (scheduler, result) => `${scheduler.report().map(describeTask).join(' | ')} => ${result}`;

// Each one receives a scheduler, and returns a text
const programs = {
  race: async (s) => {
    let stored = 0;
    const read = s.scheduleFunction(async function read() { return stored; });
    const write = s.scheduleFunction(async function write(value) { stored = value; });
    const increment = async () => { await write((await read()) + 1); };
    const all = [1, 2, 3].map(increment);
    await s.waitIdle();
    await Promise.all(all);
    return `${stored}`;
  },
  sequences: async (s) => {
    const seen = [];
    const step = (label) => ({ label, builder: async () => { seen.push(label); } });
    const first = s.scheduleSequence([step('a1'), step('a2'), step('a3')]);
    const second = s.scheduleSequence([
      step('b1'), { label: 'b2', builder: async () => { throw 'boom'; }, metadata: 'fails' }, step('b3'),
    ]);
    s.schedule(Promise.resolve(7), 'alone', 'metadata');
    await s.waitIdle();
    const [a, b] = [await first.task, await second.task];
    return [...seen, a.done, a.faulty, b.done, b.faulty].map((v) => (v === true ? 'yes' : v === false ? 'no' : v)).join(' ');
  },
  empty_sequence: async (s) => {
    const sequence = s.scheduleSequence([]);
    const { done } = await sequence.task;
    return done ? 'yes' : 'no';
  },
  wait_for: async (s) => {
    const get = s.scheduleFunction(async function get(value) { return value; });
    const sum = async () => {
      let total = 0;
      for (const value of [1, 2, 3]) total += await get(value);
      return total;
    };
    const total = sum();
    for (const value of [10, 11, 12]) get(value);
    return `${await s.waitFor(total)} left ${s.count()}`;
  },
  wait_for_failure: async (s) => {
    const get = s.scheduleFunction(async function get(value) { if (value === 2) throw 'two'; return value; });
    const fails = async () => { await get(1); await get(2); };
    const failing = fails();
    get(3);
    try {
      await s.waitFor(failing);
      return 'nothing';
    } catch (error) {
      return `${error} left ${s.count()}`;
    }
  },
  wait_next: async (s) => {
    for (const value of [1, 2, 3, 4]) s.schedule(Promise.resolve(value), `t${value}`);
    await s.waitNext(2);
    const left = s.count();
    await s.waitNext(0);
    await s.waitNext(1);
    return `left ${left} ${s.count()}`;
  },
  wait_idle: async (s) => {
    const get = s.scheduleFunction(async function get(value) { return value; });
    const chain = async (value) => { await get(value); await get(value + 10); };
    const all = [1, 2].map(chain);
    await s.waitIdle();
    await Promise.all(all);
    return `left ${s.count()}`;
  },
  // Nothing is scheduled yet when it starts to wait: all of them have to be candidates
  scheduled_while_waiting: async (s) => {
    const seen = [];
    const get = s.scheduleFunction(async function get(value) { seen.push(value); return value; });
    const waiting = s.waitNext(5);
    const all = [1, 2, 3].map((value) => get(value));
    await Promise.all(all);
    const others = [4, 5, 6].map((value) => get(value));
    await waiting;
    const left = s.count();
    await s.waitIdle();
    await Promise.all(others);
    return `${seen.join(' ')} left ${left}`;
  },
  scheduled_by_a_timer: async (s) => {
    const get = s.scheduleFunction(async function get(value) { return value; });
    const load = async (base) => {
      await later();
      const values = await Promise.all([1, 2, 3].map((i) => get(base + i)));
      return values.reduce((x, y) => x + y);
    };
    return `${await s.waitFor(load(10))} ${await s.waitFor(load(20))}`;
  },
  several_waits: async (s) => {
    const ends = [];
    const get = s.scheduleFunction(async function get(value) { return value; });
    const chain = async (name, length) => { for (let i = 0; i < length; ++i) await get(`${name}${i}`); return name; };
    const waits = [['a', 1], ['b', 2], ['c', 3]].map(async ([name, length]) => { ends.push(await s.waitFor(chain(name, length))); });
    await Promise.all(waits);
    return `${ends.join(' ')} left ${s.count()}`;
  },
  failing: async (s) => {
    const get = s.scheduleFunction(async function get(value) { if (value % 2) throw `odd ${value}`; return value; });
    const all = [1, 2, 3, 4].map(async (value) => { try { return `ok ${await get(value)}`; } catch (error) { return `ko ${error}`; } });
    await s.waitIdle();
    return (await Promise.all(all)).join(', ');
  },
  clones: async (s) => {
    const orders = [];
    for (const scheduler of [s[fc.cloneMethod](), s[fc.cloneMethod](), s]) {
      const order = [];
      const all = [1, 2, 3, 4, 5, 6].map(async (value) => { order.push(await scheduler.schedule(Promise.resolve(value))); });
      await scheduler.waitIdle();
      await Promise.all(all);
      orders.push(order.join(''));
    }
    return orders.join(' ');
  },
};

// The deeper the calls, the more promises between the end of a task and what comes next
for (const depth of [1, 2, 4, 6]) {
  programs[`depth_${depth}`] = async (s) => {
    const read = s.scheduleFunction(async function read(value) { return value; });
    const write = s.scheduleFunction(async function write(value) { return value; });
    const nest = async (level, value) => (level === 0 ? await read(value) : await nest(level - 1, value));
    const all = [1, 2, 3].map(async (value) => { await write(await nest(depth, value)); });
    await s.waitIdle();
    await Promise.all(all);
    return `left ${s.count()}`;
  };
}

async function runProgram(run) {
  const texts = [];
  const property = fc.property(fc.scheduler(), async (s) => { texts.push(shorten(describe(s, await run(s)))); });
  await fc.assert(property, { seed: 42, numRuns: NUM_RUNS });
  return texts;
}

const outcome = (d) => [d.failed ? 1 : 0, d.numRuns, d.numShrinks, d.counterexamplePath];

// Commands on a counter. A command cannot wait for a scheduled function: only one task is released at a time.
class Increment {
  constructor(step) { this.step = step; }
  async check(model) { return model.count < 9; }
  async run(model, real) {
    model.count += this.step;
    real.running.push(real.increment(this.step));
  }
  toString() { return `increment(${this.step})`; }
}
class Reset {
  check(model) { return model.count > 0; }
  async run(model, real) {
    model.count = 0;
    if (real.running.length > 3) throw 'too many'; // a command failing by itself
    real.running.push(real.reset());
  }
  toString() { return 'reset'; }
}
const commands = (constraints) =>
  fc.commands([fc.integer({ min: 1, max: 3 }).map((step) => new Increment(step)), fc.constant(new Reset())], constraints);

async function runCommands(check, seed) {
  let last;
  const d = await check(fc.property(fc.scheduler(), commands({ disableReplayLog: true }), async (s, cmds) => {
    let stored = 0;
    const read = s.scheduleFunction(async function read() { return stored; });
    const write = s.scheduleFunction(async function write(value) { stored = value; });
    const increment = async (step) => { await write((await read()) + step); };
    const model = { count: 0 };
    const real = { running: [], increment, reset: () => write(0) };
    try {
      await fc.scheduledModelRun(s, async () => ({ model, real }), cmds);
      await Promise.all(real.running);
      if (stored !== model.count) throw 'mismatch';
    } catch (error) {
      last = shorten(describe(s, `${error} ${cmds}`));
      throw error;
    }
  }), { seed });
  return [...outcome(d), last];
}

export const asynchronous = {
  programs: async () => {
    const out = {};
    for (const [name, run] of Object.entries(programs)) out[name] = await runProgram(run);
    return out;
  },
  // Shrinking the number of increments, for a given order
  shrink: async (check) => {
    const out = [];
    for (const seed of [42, 1, 2]) {
      let last;
      const d = await check(fc.property(fc.scheduler(), fc.integer({ min: 1, max: 9 }), async (s, count) => {
        let stored = 0;
        const read = s.scheduleFunction(async function read() { return stored; });
        const write = s.scheduleFunction(async function write(value) { stored = value; });
        const all = Array.from({ length: count }, async () => { await write((await read()) + 1); });
        await s.waitIdle();
        await Promise.all(all);
        if (stored === count) return true;
        last = shorten(describe(s, stored));
        return false;
      }), { seed });
      out.push([...outcome(d), d.counterexample[1], last]);
    }
    return out;
  },
  scheduler_for: async () => {
    const out = [];
    for (const ordering of [[1, 2, 3], [3, 1, 2], [2, 3, 1]]) {
      const s = fc.schedulerFor(ordering);
      const seen = [];
      const all = ['a', 'b', 'c'].map(async (name) => { seen.push(await s.schedule(Promise.resolve(name), name)); });
      await s.waitIdle();
      await Promise.all(all);
      out.push(describe(s, seen.join('')));
    }
    return out;
  },
  scheduled_commands: async (check) => {
    const out = [];
    for (const seed of [42, 1, 2, 3]) out.push(await runCommands(check, seed));
    return out;
  },
};
