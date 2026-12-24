
import fc from 'fast-check';

// oops, should be >= 0
const contains = (text, pattern) => text.indexOf(pattern) > 0;

await fc.assert(
  fc.property(
    fc.string(),
    fc.string(),
    fc.string(),
    (a, b, c) => contains(a + b + c, b),
  ),
  { seed: 7 },
);
