const order = fc.record({
  code: fc.stringMatching(/^[A-Z]{2}-\d{4}$/),
  amount: fc.integer({ min: 0, max: 100000 }),
  coupon: fc.option(fc.integer({ min: 1, max: 500 })),
}, { noNullPrototype: true });

const toPay = ({ amount, coupon }) => amount - (coupon ?? 0); // oops, can be negative

await fc.assert(
  fc.property(order, (o) => toPay(o) >= 0),
  { seed: 2024 },
);
