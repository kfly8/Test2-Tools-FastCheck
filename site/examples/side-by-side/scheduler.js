// Two increments at the same time
await fc.assert(
  fc.property(
    fc.scheduler(),
    fc.array(fc.nat(9), { maxLength: 5 }),
    async (s, numbers) => {
      let total = 0;
      const save = s.scheduleFunction(async function save(n) { return n; });
      const add = (n) => {
        const before = total;
        return save(n).then((saved) => { total = before + saved; });
      };

      const running = [];
      for (const n of numbers) {
        running.push(add(n));
        if (n % 2 === 0) await s.waitNext(1);
      }
      await s.waitIdle();
      return total === numbers.reduce((a, b) => a + b, 0);
    },
  ),
  { seed: 7 },
);
