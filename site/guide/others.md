# Functions and other values

## Functions

`fc->func` generates pure functions: the same arguments always give the same value. The calls are printed along with the
counterexample.

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'map and grep can be swapped' => [ fc->array(fc->nat), fc->func(fc->nat), fc->func(fc->boolean) ],
    sub ($numbers, $transform, $is_kept) {
        my @grep_first = map { $transform->($_) } grep { $is_kept->($_) } @$numbers;
        my @map_first  = grep { $is_kept->($_) } map { $transform->($_) } @$numbers;
        is \@grep_first, \@map_first;
    };

done_testing;
```

`fc->compare_func` generates functions suitable for `sort`, `fc->compare_boolean_func` the ones telling whether the first
argument comes before the second.

## Values requested on the way

With `fc->gen`, the test asks for its values when it needs them. No need for `chain` when one depends on another.

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'substr' => [ fc->gen ], sub ($g) {
    my $text   = $g->(string => min_length => 1);
    my $offset = $g->(nat => length($text) - 1);
    my $length = $g->(fc->nat(5));

    ok index($text, substr $text, $offset, $length) >= 0;
};

done_testing;
```

## Iterators

```perl run
use v5.36;
use Test2::Tools::FastCheck;

my ($iterator) = fc->sample(fc->iterator(fc->nat(9)), 1);
say join ' ', $iterator->take(10);
```

## Logs

`fc->context` gives an object to log into. Only the logs of the counterexample get printed.

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'never above 100' => [ fc->context, fc->array(fc->nat(60)) ], sub ($ctx, $numbers) {
    my $total = 0;

    for my $number (@$numbers) {
        $total += $number;
        $ctx->log("total: $total");
    }

    ok $total <= 100;
};

done_testing;
```
