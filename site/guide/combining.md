# Combining arbitraries

Build the arbitraries of your domain from the existing ones. Shrinking keeps working.

## map

Transforms the values:

```perl samples
fc->tuple(fc->nat(23), fc->nat(59))->map(sub ($t) { sprintf '%02d:%02d', @$t })
```

## filter

Only keeps some of them. Prefer `map` whenever possible: values get generated again until one is accepted.

```perl samples
fc->nat(100)->filter(sub ($n) { $n % 3 != 0 })
```

## chain

The next arbitrary depends on the first value. Here, an array and one of its positions:

```perl samples
fc->array(fc->nat(9), min_length => 1)->chain(sub ($numbers) {
    fc->tuple(fc->constant($numbers), fc->nat($#$numbers))
})
```

## Choices

```perl samples
fc->constant_from('red', 'green', 'blue')
```

It shrinks to its first value, so put the simplest one first.

```perl samples
fc->oneof(fc->nat, fc->string)
```

```perl samples
fc->oneof({ weight => 5, arbitrary => fc->nat }, { weight => 1, arbitrary => fc->constant('rare') })
```

`undef` from time to time:

```perl samples
fc->option(fc->nat(9))
```

## Recursive structures

`fc->letrec` gives names to arbitraries, so that they can refer to each other. `$tie->('tree')` is the one called `tree`.

```perl samples
fc->letrec(sub ($tie) {
    return {
        tree => fc->oneof({ depth_size => 'small' }, $tie->('leaf'), $tie->('node')),
        node => fc->record({ left => $tie->('tree'), right => $tie->('tree') }),
        leaf => fc->nat(9),
    };
})->{tree}
```

`depth_size` and `max_depth` prevent them from growing for ever.

`fc->memo` limits the depth with a number. Called from itself without argument, it builds the level below:

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;
use List::Util qw(max);

my $nested;
$nested = fc->memo(sub ($n) {
    my $leaf = fc->nat(9);
    return $n <= 1 ? $leaf : fc->oneof($leaf, fc->tuple($nested->(), $nested->()));
});

sub depth ($value) { ref $value ? 1 + max(map { depth($_) } @$value) : 0 }

property 'two arrays in each other at most' => [ $nested->(3) ], sub ($value) {
    ok depth($value) <= 2;
};

done_testing;
```

## Values linked together

`fc->entity_graph` generates several types of entities, and references between them:

```perl run
use v5.36;
use Test2::Tools::FastCheck;

my $graph = fc->entity_graph(
    { employee => { name => fc->string }, team => { name => fc->string } },
    {
        employee => { team => { arity => '1', type => 'team' } },
        team     => {},
    },
);

for my $sample (fc->sample($graph, 3)) {
    say scalar @{ $sample->{team} }, ' teams';
    say '  ', fc->stringify($_->{name}), ' works in ', fc->stringify($_->{team}{name}) for @{ $sample->{employee} };
}
```

## A new kind of arbitrary

Combining is enough most of the time. Otherwise, see [Writing an arbitrary](/reference#writing-an-arbitrary).
