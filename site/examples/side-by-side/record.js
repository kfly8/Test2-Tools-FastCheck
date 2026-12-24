
import fc from 'fast-check';

// An object keeps the order of its keys
const order = fc.record({
  code: fc.stringMatching(/^[A-Z]{2}-\d{4}$/),
  amount: fc.integer({ min: 0, max: 100_000 }),
  coupon: fc.option(fc.integer({ min: 1, max: 500 })),
}, { noNullPrototype: true });

// oops, can be negative
const toPay = ({ amount, coupon }) => amount - (coupon ?? 0);

await fc.assert(
  fc.property(order, (o) => toPay(o) >= 0),
  { seed: 2024 },
);
