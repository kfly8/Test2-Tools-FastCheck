# Model-based testing

Some bugs only appear after several operations, in a given order. Describe the operations, and let sequences of them be generated.

Each operation is a *command*, an object with:

- `check($model)`: can it be executed now?
- `run($model, $real)`: executes it on both sides, and dies if they do not agree,
- `to_string`: optional, for the report.

The *model* is a simplified version of the real thing: here, a plain array for a queue based on a ring buffer.

<PlaygroundExample file="queue.t" />

Run it: the counterexample is a short list of operations showing the bug. `shift` never goes back to the beginning of the
buffer. Fix it with

```perl
$self->{start} = ($self->{start} + 1) % $self->{capacity};
```

## Replay

A list of commands has its own path, printed after them as `replay_path`. Pass it to `fc->commands`, in addition to
`seed` and `path`:

```perl
fc->commands([...], replay_path => '1:B');
```

See also [Model-based testing](https://fast-check.dev/docs/guides/model-based-testing/) in the documentation of fast-check.
