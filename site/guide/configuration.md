# Configuration

## For all the properties

`fc->configure_global` changes the default [parameters](/guide/properties#parameters) of the process. Call it from a module loaded by your
tests.

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

fc->configure_global(num_runs => 10);

my $num_calls = 0;
property 'counts' => [ fc->nat ], sub ($n) { ok ++$num_calls };

is $num_calls, 10, 'runs';
done_testing;
```

To run more of them from time to time, for instance at night, set an environment variable. There is nothing to change in the tests:

```sh
FAST_CHECK_NUM_RUNS=10000 prove -l t
```

It takes precedence over `fc->configure_global`, but not over the `num_runs` of a property.

## Plugins

They are given to a property, or installed for all of them with `fc->install_global_plugin`.

| Plugin | |
| --- | --- |
| `fc->before_each($code)`, `fc->after_each($code)` | Called around each run |
| `fc->timeout($milliseconds)` | Fails if a run takes longer |
| `fc->interrupt_after_time_limit($milliseconds)` | Stops running, or shrinking, after the limit |
| `fc->skip_equal_values`, `fc->ignore_equal_values` | Do not execute the same values twice |
| `fc->unbiased` | Small values do not come more often |

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

my %cache;

property 'the cache starts empty' => [ fc->string ], sub ($key) {
    is scalar(keys %cache), 0;
    $cache{$key} = 1;
}, plugins => [ fc->before_each(sub { %cache = (); return }) ];

done_testing;
```

A run lasting for too long is only aborted if it waits for something [asynchronous](/guide/asynchronous). Otherwise, the time is checked
once it has ended.

## Have a look at the values

`fc->sample` returns some values, `fc->statistics` classifies them.

```perl run
use v5.36;
use Test2::Tools::FastCheck;

say fc->stringify($_) for fc->sample(fc->email_address, 3);

fc->log_statistics(fc->statistics(
    fc->array(fc->nat),
    sub ($numbers) { @$numbers == 0 ? 'empty' : @$numbers < 5 ? 'less than 5' : '5 or more' },
    num_runs => 1000,
));
```
