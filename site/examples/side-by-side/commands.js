
import fc from 'fast-check';

// A counter which must never go above 4
class Add {
  constructor(n) { this.n = n; }
  check(model) { return model.count + this.n <= 9; }

  run(model, real) {
    model.count += this.n;
    real.count += this.n;
    if (real.count > 4) throw new Error('too much');
  }

  toString() { return `add(${this.n})`; }
}

class Reset {
  check(model) { return model.count > 0; }

  run(model, real) {
    model.count = 0;
    real.count = 0;
  }

  toString() { return 'reset'; }
}

const setup = () => {
  return { model: { count: 0 }, real: { count: 0 } };
};

const commands = fc.commands(
  [
    fc.nat(3).map((n) => new Add(n)),
    fc.constant(new Reset()),
  ],
  { disableReplayLog: true },
);

await fc.assert(
  fc.property(commands, (commands) => {
    fc.modelRun(setup, commands);
  }),
  { seed: 11 },
);
