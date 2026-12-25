# Reading a failure

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

sub average (@numbers) {
    my $sum = 0;
    $sum += $_ for @numbers;
    return $sum / @numbers;
}

property 'between the smallest and the largest' => [ fc->array(fc->integer) ], sub ($numbers) {
    my ($min, $max) = (sort { $a <=> $b } @$numbers)[ 0, -1 ];
    my $average = average(@$numbers);
    ok $min <= $average && $average <= $max;
}, seed => 42;

done_testing;
```

The report says:

- **Counterexample**: the values making the property fail, here `[[]]`: one parameter, an empty array. `average` divides by zero.
- **Shrunk**: how many times it managed to simplify the values it first failed with.
- **Got error**: what happened with the counterexample. Assertions of the other runs are not reported.
- **`{ seed => ..., path => ... }`**: how to get there again.

## Shrinking

The first failing values are rarely nice to look at. Once a run failed, simpler values are tried for as long as they make
the property fail. Each arbitrary knows what is simpler: numbers get closer to zero, strings and arrays get shorter.

With `verbose => 2`, the report shows all of them. `x` stands for a failure, `v` for a success, and the
indentation for the values derived from the failure above:

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'small' => [ fc->nat(1000) ], sub ($n) {
    ok $n < 50;
}, seed => 1, verbose => 2;

done_testing;
```

## Replay it

Each execution picks another seed. Paste the line of the report in the parameters of the property to start directly from the
counterexample, for instance with a debugger:

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'small' => [ fc->nat(1000) ], sub ($n) {
    note "called with $n";
    ok $n < 50;
}, seed => 1, path => '0:1:0:0:1:1:0:0', end_on_failure => 1;

done_testing;
```

With `seed` only, all the runs are played again.

Once fixed, remove `seed`, `path` and `end_on_failure`: with them, the property tries the same values at each execution, and stops
looking for new failures. Keep the counterexample for the next times instead: `examples => [ [ [] ] ]`.

## Values computed by the property

The counterexample holds the generated values, not what the property computed from them. An assertion such as `is` shows
the two values it compared. Name the assertions to tell which one failed: `is $total, $expected, "total of $currency"`.

## Print your objects

Values are reported as Perl code. Define `FC_TO_STRING` in your classes to choose how their instances are printed.

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

package Point {
    sub new ($class, $x, $y) { bless { x => $x, y => $y }, $class }
    sub FC_TO_STRING ($self) { "Point($self->{x}, $self->{y})" }
}

my $point = fc->tuple(fc->nat, fc->nat)->map(sub ($t) { Point->new(@$t) });

property 'above the diagonal' => [$point], sub ($p) { ok $p->{x} <= $p->{y} };

done_testing;
```

The same goes for an object made by `map`: without `FC_TO_STRING`, the report shows the object, not the values it was
made from.
