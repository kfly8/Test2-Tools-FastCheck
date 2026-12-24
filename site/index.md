---
layout: home
hero:
  name: Test2::Tools::FastCheck
  text: Property-based testing for Perl
  tagline: A port of fast-check. The same seed gives the same values, and the same counterexamples.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Open the playground
      link: /playground
    - theme: alt
      text: Compare with fast-check
      link: /compare/side-by-side
---

<div class="vp-doc home-example">

## Try it here

This test has a bug: `sort` compares strings by default. Run it, then fix it with `sort { $a <=> $b } @$numbers` and run it
again. Perl runs in your browser: the first run downloads it.

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'sorts numbers' => [ fc->array(fc->nat) ], sub ($numbers) {
    my @sorted = sort @$numbers;

    for my $i (1 .. $#sorted) {
        ok $sorted[ $i - 1 ] <= $sorted[$i], "$sorted[$i - 1] comes before $sorted[$i]";
    }

    ok 1;
};

done_testing;
```

The test does not contain any list of numbers. `fc->array(fc->nat)` generated them, and once one of them made the test
fail, it has been reduced to two numbers: the *counterexample*.

</div>
