// One-to-one with t/lib/ParityCases.pm: same names, same arbitraries
import * as fc from 'fast-check';

const int = (min, max) => fc.integer({ min, max });
const T = (arb, view, options) => ({ arb, view, ...options });
const noExamples = { noExamples: true };
// fast-check always draws whether or not the root of the graph has a null prototype. Perl has no equivalent:
// ignore the shrink going from a null prototype to a regular one, as it leads to the same value.
const forGraph = { ...noExamples, ignoreRepeated: true };
const noProto = { noNullPrototype: true };
const append = (tuple) => (tuple[tuple.length - 1] > 10 ? fc.nat().map((n) => [...tuple, n]) : undefined);
const treeOf = (constraints, leaf = fc.nat(21)) =>
  fc.letrec((tie) => ({
    tree: fc.oneof(constraints, tie('leaf'), tie('node')),
    node: fc.record({ a: tie('tree'), b: tie('tree'), c: tie('tree') }, noProto),
    leaf,
  })).tree;
// Links between entities replaced by names, or the output would grow exponentially
const graphView = (graph) => {
  const names = new Map();
  for (const [type, entities] of Object.entries(graph)) entities.forEach((e, i) => names.set(e, `<${type}#${i}>`));
  const view = (v) => names.get(v) ?? (Array.isArray(v) ? v.map(view) : v);
  const flatten = (e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, view(v)]));
  return Object.fromEntries(Object.entries(graph).map(([type, entities]) => [type, entities.map(flatten)]));
};
const graphTypes = { node: { id: fc.string({ size: 'xsmall' }) } };

export const cases = {
  integer: fc.integer(),
  'integer 0..0': int(0, 0),
  'integer 1..2**32': int(1, 2 ** 32),
  'integer -5..10': int(-5, 10),
  'integer 100..5000': int(100, 5000),
  'integer -5000..-100': int(-5000, -100),
  'integer safe': int(-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER),
  'integer 2**40..2**45': int(2 ** 40, 2 ** 45),
  nat: fc.nat(),
  'nat 1000': fc.nat(1000),
  max_safe_integer: fc.maxSafeInteger(),
  max_safe_nat: fc.maxSafeNat(),
  big_int: fc.bigInt(),
  'big_int min': fc.bigInt({ min: 1n << 16n }),
  'big_int max': fc.bigInt({ max: 1n << 64n }),
  'big_int min max': fc.bigInt({ min: 1n << 16n, max: 1n << 64n }),
  'big_int negative': fc.bigInt({ min: -(1n << 80n), max: -5n }),
  'big_int small': fc.bigInt(-3n, 12n),
  boolean: fc.boolean(),
  constant: fc.constant('x'),
  constant_from: fc.constantFrom('a', 1, null, 'b', true, 2.5),
  map_to_constant: fc.mapToConstant(
    { num: 26, build: (v) => String.fromCharCode(v + 97) },
    { num: 10, build: (v) => String.fromCharCode(v + 48) },
  ),
  filter: fc.nat().filter((n) => n % 3 !== 0),
  map: fc.nat().map((n) => String(n)),
  'map unmapper': fc.nat().map((n) => String(n), (s) => { if (!/^\d+$/.test(s)) throw new Error(); return Number(s); }),
  chain: fc.nat(20).chain((n) => fc.clone(fc.nat(n), n)),
  'chain array': fc.nat(5).chain((n) => fc.array(fc.nat(100), { minLength: n, maxLength: n + 3 })),
  chain_until: fc.chainUntil(fc.nat().map((n) => [n]), append),
  no_bias: fc.noBias(fc.integer()),
  no_shrink: fc.noShrink(fc.integer()),
  limit_shrink: fc.limitShrink(fc.nat(), 4),
  'limit_shrink array': fc.limitShrink(fc.array(fc.nat()), 7),
  tuple: fc.tuple(fc.nat(), fc.string(), fc.boolean()),
  'tuple empty': fc.tuple(),
  clone: fc.clone(fc.nat(), 2),
  'clone array': fc.clone(fc.array(fc.nat(9)), 3),
  option: fc.option(fc.nat()),
  'option freq nil': fc.option(fc.string(), { freq: 2, nil: 'none' }),
  oneof: fc.oneof(fc.nat(), fc.string({ unit: 'grapheme-ascii', minLength: 1, maxLength: 1 })),
  'oneof weighted': fc.oneof(
    { weight: 1, arbitrary: fc.nat() },
    { weight: 5, arbitrary: fc.string({ unit: 'grapheme-ascii', minLength: 1, maxLength: 1 }) },
  ),
  'oneof cross shrink': fc.oneof({ withCrossShrink: true }, fc.boolean(), fc.nat(), fc.array(fc.nat())),
  'letrec chain': fc.letrec((tie) => ({
    tree: fc.nat(1).chain((id) => (id === 0 ? tie('leaf') : tie('node'))),
    node: fc.record({ left: tie('tree'), right: tie('tree') }, noProto),
    leaf: fc.nat(21),
  })).tree,
  'letrec max_depth': treeOf({ withCrossShrink: true, maxDepth: 2 }),
  'letrec depth_size': treeOf({ withCrossShrink: true, depthSize: 'small' }),
  'letrec depth_size xsmall': treeOf({ depthSize: 'xsmall' }),
  'letrec depth_size number': treeOf({ depthSize: 3, maxDepth: 5 }),
  'letrec depth_identifier': fc.letrec((tie) => {
    const depthIdentifier = fc.createDepthIdentifier();
    return { list: fc.array(fc.oneof({ depthIdentifier }, fc.nat(9), tie('list')), { depthIdentifier }) };
  }).list,
  memo: (() => {
    const tree = fc.memo((n) => (n <= 1 ? fc.nat(9) : fc.oneof(fc.nat(9), node(n))));
    const node = fc.memo((n) => (n <= 1 ? fc.nat(9) : fc.tuple(tree(), tree())));
    return tree(4);
  })(),
  array: fc.array(fc.nat()),
  'array lengths': fc.array(fc.integer(), { minLength: 2, maxLength: 5 }),
  'array max_length': fc.array(fc.nat(), { maxLength: 30 }),
  'array xsmall': fc.array(fc.nat(), { size: 'xsmall' }),
  'array medium': fc.array(fc.nat(9), { size: 'medium' }),
  'array +1': fc.array(fc.nat(9), { size: '+1' }),
  'array size max': fc.array(fc.nat(9), { maxLength: 40, size: 'max' }),
  'array of arrays': fc.array(fc.array(fc.string())),
  unique_array: fc.uniqueArray(fc.nat()),
  'unique_array narrow': fc.uniqueArray(fc.nat(6), { minLength: 3 }),
  'unique_array selector': fc.uniqueArray(fc.tuple(fc.nat(9), fc.string()), { selector: (t) => t[0] }),
  'unique_array comparator': fc.uniqueArray(fc.nat(50), { comparator: (a, b) => a % 7 === b % 7 }),
  'unique_array SameValue': fc.uniqueArray(fc.double({ min: -1, max: 1 }), { comparator: 'SameValue' }),
  'unique_array SameValueZero': fc.uniqueArray(fc.constantFrom(0, -0, NaN, 1, 'a'), { comparator: 'SameValueZero' }),
  'unique_array IsStrictlyEqual': fc.uniqueArray(fc.constantFrom(0, -0, NaN, 1, 'a'), { comparator: 'IsStrictlyEqual' }),
  sparse_array: fc.sparseArray(fc.nat()),
  'sparse_array no trailing': fc.sparseArray(fc.nat(), { noTrailingHole: true }),
  'sparse_array constraints': fc.sparseArray(fc.nat(), { minNumElements: 2, maxNumElements: 5, maxLength: 20 }),
  subarray: fc.subarray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3]),
  'subarray lengths': fc.subarray(['a', 'b', 'c', 'd', 'e', 'f'], { minLength: 2, maxLength: 4 }),
  shuffled_subarray: fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3]),
  'shuffled_subarray full': fc.shuffledSubarray([1, 2, 3, 4, 5, 6], { minLength: 6 }),
  string: fc.string(),
  'string lengths': fc.string({ minLength: 3, maxLength: 8 }),
  'string grapheme': fc.string({ unit: 'grapheme' }),
  'string grapheme-composite': fc.string({ unit: 'grapheme-composite' }),
  'string binary': fc.string({ unit: 'binary' }),
  'string binary-ascii': fc.string({ unit: 'binary-ascii' }),
  'string custom unit': fc.string({ unit: fc.constantFrom('ab', 'c', 'bc') }),
  'string medium': fc.string({ size: 'medium' }),
  base64_string: fc.base64String(),
  'base64_string lengths': fc.base64String({ minLength: 5, maxLength: 17 }),
  mixed_case: fc.mixedCase(fc.constant('cCbAabBAcaBCcCACcABaCAaAabBACaBcBb')),
  'mixed_case string': fc.mixedCase(fc.string({ unit: fc.constantFrom('a', 'b', 'c') })),
  'mixed_case long': fc.mixedCase(fc.constant('abcdefghij'.repeat(8))),
  'mixed_case toggle': fc.mixedCase(fc.string({ unit: fc.constantFrom('a', '1') }), {
    toggleCase: (c) => (c === '1' ? '!' : c === '!' ? '1' : c),
    untoggleAll: (s) => s.replace(/!/g, '1'),
  }),
  lorem: fc.lorem(),
  'lorem max_count': fc.lorem({ maxCount: 3 }),
  'lorem sentences': fc.lorem({ mode: 'sentences' }),
  double: fc.double(),
  'double -1..1': fc.double({ min: -1, max: 1 }),
  'double below -0': fc.double({ min: -1, max: -0, maxExcluded: true, noNaN: true }),
  'double above -0': fc.double({ min: -0, max: 1e-323, noNaN: true }),
  'double 0..1 excluded': fc.double({ min: 0, max: 1, minExcluded: true, maxExcluded: true, noNaN: true }),
  'double finite': fc.double({ noDefaultInfinity: true, noNaN: true }),
  'double no_integer': fc.double({ noInteger: true }),
  'double no_integer range': fc.double({ noInteger: true, min: -10, max: 1e300 }),
  float: fc.float(),
  'float 0..1': fc.float({ min: 0, max: 1, noNaN: true }),
  'float no_integer': fc.float({ noInteger: true, noDefaultInfinity: true }),
  uuid: fc.uuid(),
  'uuid 4': fc.uuid({ version: 4 }),
  'uuid 1,7': fc.uuid({ version: [1, 7] }),
  ulid: fc.ulid(),
  ip_v4: fc.ipV4(),
  ip_v4_extended: fc.ipV4Extended(),
  ip_v6: fc.ipV6(),
  domain: fc.domain(),
  'domain medium': fc.domain({ size: 'medium' }),
  email_address: fc.emailAddress(),
  'email_address medium': fc.emailAddress({ size: 'medium' }),
  web_authority: fc.webAuthority(),
  'web_authority all': fc.webAuthority({ withUserInfo: true, withPort: true, withIPv4: true, withIPv6: true, withIPv4Extended: true }),
  web_segment: fc.webSegment(),
  web_fragments: fc.webFragments(),
  web_query_parameters: fc.webQueryParameters(),
  web_path: fc.webPath(),
  'web_path large': fc.webPath({ size: 'medium' }),
  web_url: fc.webUrl(),
  'web_url all': fc.webUrl({
    withFragments: true, withQueryParameters: true, validSchemes: ['ftp', 'https'], authoritySettings: { withPort: true, size: '-1' },
  }),
  record: fc.record({ k1: fc.nat(), k2: fc.string() }, noProto),
  'record optional': fc.record({ k1: fc.nat(), k2: fc.nat() }, { requiredKeys: [], ...noProto }),
  'record required_keys': fc.record({ b: fc.nat(), a: fc.option(fc.nat()), c: fc.boolean() }, { requiredKeys: ['a'], ...noProto }),
  dictionary: fc.dictionary(fc.string(), fc.nat(), noProto),
  'dictionary keys': fc.dictionary(fc.constantFrom('a', 'b', 'c', 'd'), fc.nat(), { minKeys: 1, maxKeys: 3, ...noProto }),
  object: T(fc.object(), undefined, noExamples),
  'object max_depth': T(fc.object({ maxDepth: 1, maxKeys: 3 }), undefined, noExamples),
  anything: T(fc.anything(), undefined, noExamples),
  'anything options': T(fc.anything({
    key: fc.constantFrom('k', 'l'), values: [fc.nat(), fc.boolean()], withBigInt: true, withSparseArray: true, depthSize: 'medium', size: 'xsmall',
  }), undefined, noExamples),
  json_value: T(fc.jsonValue(), undefined, noExamples),
  'json_value max_depth': T(fc.jsonValue({ maxDepth: 1, stringUnit: 'grapheme-ascii' }), undefined, noExamples),
  json: T(fc.json(), (s) => JSON.parse(s), noExamples),
  func: T(fc.func(fc.nat()), (f) => [f(), f(1), f(1, 2), f([3])], noExamples),
  compare_func: T(fc.compareFunc(), (f) => [f(1, 2), f(2, 1), f(1, 1)], noExamples),
  compare_boolean_func: T(fc.compareBooleanFunc(), (f) => [f(1, 2), f(2, 1), f(1, 1)], noExamples),
  iterator: T(fc.iterator(fc.nat()), (it) => [...it.take(4)], noExamples),
  'iterator bounds': T(fc.iterator(fc.string(), { minLength: 1, maxLength: 3 }), (it) => [...it], noExamples),
  'iterator infinite': T(fc.iterator(fc.nat(9), { minLength: Infinity }), (it) => [...it.take(6)], noExamples),
  gen: T(fc.gen(), (g) => [g(fc.integer), g(fc.integer)], noExamples),
  'gen mixed': T(fc.gen(), (g) => {
    const n = g(fc.nat, { max: 5 });
    const items = [];
    for (let i = 0; i < n; ++i) items.push(g(fc.string, { maxLength: 3 }));
    return [n, items, g(fc.boolean)];
  }, noExamples),
  'gen in array': T(fc.array(fc.gen(), { maxLength: 3 }), (gs) => gs.map((g) => [g(fc.nat), g(fc.nat, 9)]), noExamples),
  'context in tuple': T(fc.tuple(fc.context(), fc.nat()), ([c, n]) => { c.log(`v${n}`); return [c.size(), n]; }, noExamples),
  'entity_graph successor': T(
    fc.entityGraph(graphTypes, { node: { next: { arity: '0-1', type: 'node', strategy: 'successor' } } }, noProto), graphView, forGraph),
  'entity_graph many': T(fc.entityGraph(graphTypes, { node: { links: { arity: 'many', type: 'node' } } }, noProto), graphView, forGraph),
  'entity_graph inverse': T(fc.entityGraph(
    { employee: { name: fc.nat(99) }, team: { label: fc.nat(99) } },
    {
      employee: { team: { arity: '1', type: 'team' }, boss: { arity: '0-1', type: 'employee', strategy: 'successor' } },
      team: { members: { arity: 'inverse', type: 'employee', forwardRelationship: 'team' } },
    },
    { ...noProto, initialPoolConstraints: { team: { maxLength: 0 }, employee: { minLength: 1, maxLength: 3 } }, unicityConstraints: { team: (t) => t.label } },
  ), graphView, forGraph),
  'entity_graph exclusive': T(fc.entityGraph(
    { user: { id: fc.nat(9) }, profile: { bio: fc.string({ size: 'xsmall' }) } },
    { user: { profile: { arity: '1', type: 'profile', strategy: 'exclusive' }, others: { arity: 'many', type: 'user' } }, profile: {} },
    noProto,
  ), graphView, forGraph),
  're email': T(fc.stringMatching(/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/u)),
  're email max_length': fc.stringMatching(/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/u, { maxLength: 10 }),
  're unanchored': fc.stringMatching(/foo|b[^x]r|(?:z{2,3}y?)*/u),
  're escapes': fc.stringMatching(/^\d+\s\w\W\D\S.\x41\u{1f431}\n[^\d\s]$/u),
  're groups': fc.stringMatching(/^(a|b(?:c|)|(?<n>d+)){1,4}?$/u),
  're groups max_length': fc.stringMatching(/^(a|bb(?:c|)|(?<n>d+)){1,4}x{2,}y?$/u, { maxLength: 9 }),
  're property': fc.stringMatching(/^\p{Script=Thai}{2}\p{ASCII_Hex_Digit}\P{ASCII}$/u),
  're xsmall': fc.stringMatching(/^[\w-]*$/u, { size: 'xsmall' }),
};
