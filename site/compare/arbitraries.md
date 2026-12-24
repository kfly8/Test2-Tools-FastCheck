# All the arbitraries

For each of these arbitraries, this page generates 20 values with fast-check 5.0.1 and with the port, both running in your browser. Then it looks for a
counterexample to something failing one time out of three, and compares how it gets shrunk. Nothing has been recorded beforehand: pick
any seed.

<ClientOnly><AllArbitraries /></ClientOnly>

Values are displayed in a notation common to both languages: `u` stands for `undef`, `null` and `undefined`, `T` and `F` for booleans, and
`n3ff8000000000000` for a floating point number, given by its bytes.

The definitions are in [cases.mjs](https://github.com/kfly8/Test2-Tools-FastCheck/blob/main/author/parity/cases.mjs) for JavaScript, and in
[ParityCases.pm](https://github.com/kfly8/Test2-Tools-FastCheck/blob/main/t/lib/ParityCases.pm) for Perl. The tests of the module do the same with recorded values.
