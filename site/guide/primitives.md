# Primitives

An *arbitrary* generates values, and knows how to simplify them. The examples of this page display some of the values: change the
constraints, and generate new ones.

Constraints are given as pairs, or as a hash reference. A misspelled one is an error.

## Integers

```perl samples
fc->integer
```

32-bit signed integers by default. Small values, and values close to the bounds, come more often than the others: that is where
bugs hide.

```perl samples
fc->integer(min => -10, max => 10)
```

`fc->nat` starts from 0, and accepts a maximum:

```perl samples
fc->nat(100)
```

`fc->max_safe_integer` and `fc->max_safe_nat` go up to 2<sup>53</sup> − 1. For anything larger, `fc->big_int` produces instances of
Math::BigInt:

```perl samples
fc->big_int(min => 0, max => Math::BigInt->new(2)->bpow(100))
```

## Floating point numbers

```perl samples
fc->double
```

They include infinities and NaN, unless told otherwise:

```perl samples
fc->double(min => 0, max => 1, max_excluded => 1, no_nan => 1)
```

`fc->float` only generates numbers fitting in 32 bits. Both accept `min`, `max`, `min_excluded`, `max_excluded`,
`no_default_infinity`, `no_nan` and `no_integer`.

## Booleans

```perl samples
fc->boolean
```

`fc->falsy` generates everything that is false for Perl:

```perl samples
fc->falsy
```

## Dates

Instances of Time::Piece. The bounds are numbers of seconds since the epoch, or objects having a method `epoch`.

```perl samples
fc->date(min => 0, max => 2_000_000_000)
```
