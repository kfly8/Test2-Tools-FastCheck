
import fc from 'fast-check';

const show = async (arb) => {
  const values = await fc.sample(arb, { seed: 1, numRuns: 4 });
  for (const value of values) console.log(fc.stringify(value));
  console.log('');
};

await show(fc.integer({ min: -100, max: 100 }));
await show(fc.array(fc.nat(99), { minLength: 1, maxLength: 5 }));
await show(fc.uuid());
await show(fc.emailAddress());
await show(fc.webUrl());
await show(fc.stringMatching(/^v\d\.\d+(-rc\d)?$/));
