await fc.assert(
  fc.property(fc.array(fc.nat()), (numbers) => {
    const sorted = [...numbers].sort(); // oops, sorts them as strings
    return sorted.every((x, i) => i === 0 || sorted[i - 1] <= x);
  }),
  { seed: 42 },
);
