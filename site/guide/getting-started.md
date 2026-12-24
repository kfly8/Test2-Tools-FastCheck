# Getting started

Test2::Tools::FastCheck checks that something is true for *any* input, instead of a few examples picked by hand. It is a
port of [fast-check](https://fast-check.dev/), a library for JavaScript. To know more about the approach, its documentation
is the place to go:

- [What is property-based testing?](https://fast-check.dev/docs/introduction/what-is-property-based-testing/)
- [Why property-based testing?](https://fast-check.dev/docs/introduction/why-property-based/)

## Install

Perl 5.36 or later is required. The module is not on CPAN yet, install it from GitHub:

```sh
cpanm https://github.com/kfly8/Test2-Tools-FastCheck.git
```

## Write a first property

A property has a name, a list of *arbitraries*, and a function. The arbitraries generate the parameters of the function,
which gets called 100 times. It contains the assertions you are used to.

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

sub encode ($text) { $text =~ s/([^A-Za-z0-9])/sprintf '%%%02X', ord $1/ger }
sub decode ($text) { $text =~ s/%([0-9A-F]{2})/chr hex $1/ger }

property 'decode is the opposite of encode' => [ fc->string ], sub ($text) {
    is decode(encode($text)), $text;
};

done_testing;
```

Whatever the number of runs, a property is one assertion in the output.

All the examples of this site can be edited and executed. By default, strings are made of ASCII characters. Is it still
correct with other ones? Replace `fc->string` by `fc->string(unit => 'grapheme')`, and run the example again.

## What to check

The function does not know the values in advance, so it cannot compare with an expected result. Look for
something else that has to be true:

| Idea | Example |
| --- | --- |
| Going there and back | `decode(encode($x))` is `$x` |
| Something that never changes | a sorted list has the same length as the original one |
| Doing it twice is the same as once | `trim(trim($x))` is `trim($x)` |
| Another way to get the result | the fast version agrees with the naive one |
| It does not die | whatever the user typed |

The [playground](/playground) has a complete example for most of them.

## With Test::More

`property` emits assertions through Test2, which is also what Test::More relies on. Any tool based on it works:

```perl run
use v5.36;
use Test::More;
use Test2::Tools::FastCheck;

property 'uc does not change the length' => [ fc->string ], sub ($text) {
    cmp_ok length(uc $text), '==', length $text;
};

done_testing;
```

That is not true for all the characters: try `fc->string(unit => fc->constant_from('s', "\xdf"))`, the second one being the German ß.
