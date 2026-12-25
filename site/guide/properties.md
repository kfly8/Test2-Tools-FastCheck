# Properties

```perl
property $name => \@arbitraries, $code, %parameters;
```

`$code` receives one value per arbitrary. A run fails when one of its assertions fails, or when it dies. The value it
returns does not matter, but at least one assertion has to be executed.

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'repeat' => [ fc->string, fc->nat(5) ], sub ($text, $times) {
    my $repeated = $text x $times;
    is length $repeated, $times * length $text, 'length';
    like $repeated, qr/^\Q$text\E/, 'starts with the text' if $times > 0;
};

done_testing;
```

## Preconditions

`fc->pre` drops the current values when the condition is false. The run is neither a success nor a failure, and gets
replaced by another one.

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'quotient and remainder' => [ fc->nat, fc->nat(100) ], sub ($x, $y) {
    fc->pre($y != 0);
    is int($x / $y) * $y + $x % $y, $x;
};

done_testing;
```

When most of the values would be dropped, generate the right ones instead: `fc->integer(min => 1, max => 100)`.

## Parameters

They come after the function. The most useful ones:

| Parameter | |
| --- | --- |
| `num_runs` | Number of runs, 100 by default |
| `seed`, `path`, `end_on_failure` | [Replay a failure](/guide/failures#replay-it) |
| `examples` | Values to execute first |
| `verbose` | `1` to report all the failing values, `2` to report all the runs |
| `plugins` | See [configuration](/guide/configuration#plugins) |

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'reverse twice' => [ fc->string ], sub ($text) {
    is scalar reverse(scalar reverse $text), $text;
}, num_runs => 500, examples => [ [''], ['level'] ];

done_testing;
```

`examples` is a list of lists: each of them has one value per arbitrary. They count among the `num_runs` runs.

## Leave the values as they are

A property must not modify the arrays, hashes and objects it receives. [Shrinking](/guide/failures#shrinking) starts from
them, so the counterexample can be wrong, and the search may never end:

| In the property | What happens when it fails |
| --- | --- |
| `@$numbers = sort { $a <=> $b } @$numbers` | The report shows the sorted array, not the one that failed |
| `shift @$numbers` until nothing is left | The report shows `[]` |
| `push @$numbers, 99` | Arrays get longer instead of shorter: shrinking may never end |

Work on a copy. When the code you test modifies its arguments, give it the copy:

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

sub sort_in_place ($numbers) { @$numbers = sort { $a <=> $b } @$numbers }

property 'sorting keeps the length' => [ fc->array(fc->integer) ], sub ($numbers) {
    my @sorted = @$numbers;
    sort_in_place(\@sorted);
    is scalar @sorted, scalar @$numbers;
};

done_testing;
```

This copies one level. For nested values, use `dclone` from `Storable`.

The same goes for what the functions given to `map`, `chain`, `chain_until` and `filter` receive, and for the values coming
from `fc->gen`, from the functions of `fc->func` and from `fc->iterator`.

fast-check works the same way. Copying every value would slow down all the properties, as its author explains in
[dubzzz/fast-check#3237](https://github.com/dubzzz/fast-check/issues/3237).

## Without Test2

`fc->assert` dies with the report when a property fails, and does nothing otherwise. The function can then return a
boolean instead of calling assertions.

```perl run
use v5.36;
use Test2::Tools::FastCheck;

fc->assert(fc->property(fc->nat, fc->nat, sub ($x, $y) { $x + $y >= $x }));
say 'No counterexample';

my $details = fc->check(fc->property(fc->nat, sub ($x) { $x < 1000 }));
say 'Counterexample of the second one: ', fc->stringify($details->{counterexample});
```

`fc->check` never dies. It returns the details of the execution.
