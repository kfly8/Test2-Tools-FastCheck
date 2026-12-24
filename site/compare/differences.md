# Coming from fast-check

## Names

Methods and constraints are in snake case, and constraints are pairs instead of an object:

| fast-check | Perl |
| --- | --- |
| `fc.uniqueArray(arb, { minLength: 1 })` | `fc->unique_array($arb, min_length => 1)` |
| `fc.constantFrom('a', 'b')` | `fc->constant_from('a', 'b')` |
| `arb.map((x) => x + 1)` | `$arb->map(sub ($x) { $x + 1 })` |
| `fc.ipV4()`, `fc.bigInt()` | `fc->ip_v4`, `fc->big_int` |
| `await fc.assert(fc.property(arb, fn), { seed })` | `fc->assert(fc->property($arb, $fn), seed => $seed)` |
| `fc.scheduler()`, `s.scheduleFunction(fn)` | `fc->scheduler`, `$s->schedule_function($name, $fn)` |
| `await s.waitIdle()` | `await $s->wait_idle` |
| `test.prop([arb])('name', fn)` | `property 'name' => [$arb], $fn` |

The last line refers to [`@fast-check/vitest`](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/):
`property` plays the same role for Test2.

## Not available

What is specific to JavaScript: typed arrays, `Set`, `Map`, boxed values, null prototypes, and `act`, the constraint of the scheduler
for React. `waitOne` and `waitAll`, deprecated, are not available either.

## Values

- `undef` stands for both `null` and `undefined`.
- The keys of a hash have no order. To get the values of fast-check from the same seed, give the model of `record` as an array reference:
  `fc->record([ b => ..., a => ... ])`.
- `falsy` generates what is false for Perl, `'0'` included.
- `date` generates instances of Time::Piece, with a precision of one second.
- Strings such as `__proto__` come from time to time in JavaScript. Here, they are the ones likely to break Perl: `0 but true`, `1e1000`, `ARRAY(0x0)`,
  `DESTROY`...
- `string_matching` reads the syntax of Perl.

## Execution

- The function of `fc->property` fails when it dies, or returns a *defined* false value. With `property`, what it returns is ignored.
- The function may be [asynchronous](/guide/asynchronous), but `fc->assert` waits for the end by itself.
- `timeout` and `interrupt_after_time_limit` can only abort a run waiting for something asynchronous.
- Reports contain the error by default, and code in Perl.

The complete list is in [PORTING.md](https://github.com/kfly8/Test2-Tools-FastCheck/blob/main/PORTING.md).
