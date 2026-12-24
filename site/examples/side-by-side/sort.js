
import fc from 'fast-check';

await fc.assert(
  fc.property(fc.array(fc.nat()), (numbers) => {
    const sorted = [...numbers].sort(); // oops, as strings
    return !sorted.some((x, i) => i > 0 && sorted[i - 1] > x);
  }),
  { seed: 42 },
);
