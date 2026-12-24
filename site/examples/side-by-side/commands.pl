use v5.36;
use Test2::Tools::FastCheck;

# A counter which must never go above 4
package Add {
    sub new ($class, $n) { bless { n => $n }, $class }
    sub check ($self, $model) { $model->{count} + $self->{n} <= 9 }

    sub run ($self, $model, $real) {
        $model->{count} += $self->{n};
        $real->{count}  += $self->{n};
        die 'too much' if $real->{count} > 4;
    }

    sub to_string ($self) { "add($self->{n})" }
}

package Reset {
    sub check ($self, $model) { $model->{count} > 0 }

    sub run ($self, $model, $real) {
        $model->{count} = 0;
        $real->{count}  = 0;
    }

    sub to_string ($self) { 'reset' }
}

my $setup = sub {
    return { model => { count => 0 }, real => { count => 0 } };
};

my $commands = fc->commands(
    [
        fc->nat(3)->map(sub ($n) { Add->new($n) }),
        fc->constant(bless {}, 'Reset'),
    ],
    disable_replay_log => 1
);

fc->assert(
    fc->property($commands, sub ($commands) {
        fc->model_run($setup, $commands);
    }),
    seed => 11
);
