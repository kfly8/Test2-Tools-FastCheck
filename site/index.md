---
layout: home
title: Property-based testing for Perl
markdownStyles: false
---

<div class="landing">
<section class="landing-section">
<div class="landing-text">

# Property-based testing for Perl

Say what has to be true for any input. Test2::Tools::FastCheck looks for one that breaks it, then makes it as small as it
can.

<div class="landing-actions">

[Get started](/guide/getting-started) [Open the playground](/playground)

</div>
<div class="landing-note">

This test has a bug: `sort` compares strings by default. Run it, then use `sort { $a <=> $b } @$numbers` and run it
again. Everything happens in your browser: the first run downloads Perl.

</div>
</div>
<div class="vp-doc landing-evidence">

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'sorts' => [ fc->array(fc->nat(100)) ], sub ($numbers) {
    my @sorted = sort @$numbers;

    for my $i (1 .. $#sorted) {
        ok $sorted[ $i - 1 ] <= $sorted[$i];
    }

    ok 1;
}, seed => 48;

done_testing;
```

</div>
</section>
<section class="landing-section">
<div class="landing-text">

## From nine numbers to two

The test does not contain any list: `fc->array(fc->nat(100))` generates them. Once a list makes it fail, simpler ones
are tried, for as long as they fail too.

What remains is the *counterexample*. Sorted as strings, 10 comes before 2: there is nothing else to look at.

[Reading a failure](/guide/failures)

</div>
<div class="landing-evidence">

<ShrinkingSteps :steps="[[69,99,18,34,0,4,95,3,17],[0,4,95,3,17],[95,3,17],[3,17],[2,17],[2,13],[2,11],[2,10]]" />

</div>
</section>
<section class="landing-facts">
<div>

## The same as fast-check

This is a port of [fast-check](https://fast-check.dev/), from JavaScript. The same seed gives the same values, and the same
counterexamples, except where the languages differ.

[Check it in your browser](/compare/side-by-side)

</div>
<div>

## All of it

Dates, emails, regular expressions, recursive data, sequences of commands, races in asynchronous code. Only what is
deprecated or specific to JavaScript is missing.

[What differs](/compare/differences)

</div>
<div>

## In your usual tests

A property is one assertion of a test file, next to the other ones. It also works with Test::More.

[Write a first property](/guide/getting-started)

</div>
</section>
</div>
