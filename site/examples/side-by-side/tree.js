const { tree } = fc.letrec((tie) => ({
  tree: fc.oneof({ depthSize: 'small', withCrossShrink: true }, fc.nat(9), tie('node')),
  node: fc.tuple(tie('tree'), tie('tree')),
}));

const depth = (t) => (Array.isArray(t) ? 1 + Math.max(...t.map(depth)) : 0);

await fc.assert(
  fc.property(tree, (t) => depth(t) < 3),
  { seed: 5 },
);
