
import fc from 'fast-check';

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

async function save(n) { return n; }

// Two increments at the same time
await fc.assert(
  fc.property(
    fc.scheduler(),
    fc.array(fc.nat(9), { maxLength: 5 }),
    async (s, numbers) => {
      let total = 0;
      const saveLater = s.scheduleFunction(save);
      const add = (n) => {
        const before = total;
        return saveLater(n).then((saved) => {
          total = before + saved;
        });
      };

      const running = [];
      for (const n of numbers) {
        running.push(add(n));
        if (n % 2 === 0) await s.waitNext(1);
      }
      await s.waitIdle();
      return total === sum(numbers);
    },
  ),
  { seed: 7 },
);
