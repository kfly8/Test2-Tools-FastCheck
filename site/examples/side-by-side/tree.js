
import fc from 'fast-check';
const { max } = Math;

const { tree } = fc.letrec((tie) => {
  return {
    tree: fc.oneof(
      { depthSize: 'small', withCrossShrink: true },
      fc.nat(9),
      tie('node'),
    ),
    node: fc.tuple(tie('tree'), tie('tree')),
  };
});

const depth = (t) => {
  if (!Array.isArray(t)) return 0;
  return 1 + max(...t.map(depth));
};

await fc.assert(
  fc.property(tree, (t) => depth(t) < 3),
  { seed: 5 },
);
