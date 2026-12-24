# Asynchronous code

`property` waits for what its function returns, whatever the event loop is. With [Future::AsyncAwait](https://metacpan.org/pod/Future::AsyncAwait):

```perl
use Future::AsyncAwait;

property 'keeps what has been stored' => [ fc->string, fc->string ], async sub ($key, $value) {
    await $store->set($key, $value);
    my $stored = await $store->get($key);
    is $stored, $value;
};
```

It works with:

- `Future` and its subclasses: `IO::Async::Future`, `Future::Mojo`, `AnyEvent::Future`, the ones of `Future::IO`,
- `Mojo::Promise`, `Promise::XS`, and `Promises` having an event loop as its backend,
- the condition variables of `AnyEvent`, and the threads of `Coro` waiting for them,
- any other class following `Future::AsyncAwait::Awaitable`,
- the ones you describe with [`fc->register_awaitable`](/reference#fc-register-awaitable-class-then-code-defer-code-wait-code).

None of them is required to install the module.

## Race conditions

Most of the time, operations end in the order in which they have been started. `fc->scheduler` generates the other orders: it holds the
results of the asynchronous operations, and releases them one by one.

This box searches again whenever its query changes. What if the first search ends after the second one?

<PlaygroundExample file="search.t" />

The counterexample is the order making it fail, followed by the queries. As in fast-check, the order itself does not get shrunk: run it again
if the list of queries is longer than this one.

```text
Counterexample: [fc->scheduler_for('
-> [task2] function::search("raku") resolved with value "about raku"
-> [task1] function::search("perl") resolved with value "about perl"'),["perl","raku"]]
```

To fix it, ignore the results of the older queries:

```perl
sub type ($self, $query) {
    my $id = ++$self->{last_id};

    return $self->{search}->($query)->on_done(sub ($results) {
        $self->{results} = $results if $id == $self->{last_id};
    });
}
```

::: info
Perl runs in your browser without `Future::AsyncAwait`, written in C. This is why the example relies on callbacks. With it, the class would be:

```perl
async sub type ($self, $query) {
    $self->{results} = await $self->{search}->($query);
    return;
}
```
:::

## Scheduler

| Method | |
| --- | --- |
| `schedule($awaitable, $label)` | Holds the outcome of an operation already started |
| `schedule_function($name, $code)` | A function whose results are held |
| `schedule_sequence([ $code, ... ])` | Operations executed one after the other |
| `wait_idle` | Releases everything, including what gets scheduled in the meantime |
| `wait_next($count)` | Releases `$count` operations |
| `wait_for($awaitable)` | Releases operations until this one is settled |
| `count`, `report` | What is still held, and the list of all the operations |

- Waiting for an operation which is still held never ends. Use `fc->timeout` to turn it into a failure.
- Keep what `async sub` returns until the end of the run, as `@typed` does: `Future::AsyncAwait` stops the ones nobody refers to.

## Keep the bug as a test

`fc->scheduler_for` releases the operations in the given order. Copy it from the counterexample, or give the numbers of the operations:

```perl
my $scheduler = fc->scheduler_for([ 2, 1 ]);
```

## Commands

[Model-based testing](/guide/model-based-testing) has two other functions, for commands whose `check` or `run` are asynchronous:

- `fc->async_model_run($setup, $commands)` waits for each command before executing the next one,
- `fc->scheduled_model_run($scheduler, $setup, $commands)` also releases the operations of the scheduler between them.

## Time limits

`fc->timeout` and `fc->interrupt_after_time_limit` abort a run which is waiting for something. See [Configuration](/guide/configuration#plugins).

The documentation of fast-check has more about [race conditions](https://fast-check.dev/docs/guides/race-conditions/).
