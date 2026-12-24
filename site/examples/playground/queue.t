use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

# A queue with a fixed capacity, based on a ring buffer
package Queue {
    sub new ($class, $capacity) {
        return bless { items => [], start => 0, size => 0, capacity => $capacity }, $class;
    }

    sub push ($self, $item) {
        my $end = ($self->{start} + $self->{size}) % $self->{capacity};
        $self->{items}[$end] = $item;
        ++$self->{size};
    }

    sub shift ($self) {
        my $item = $self->{items}[ $self->{start} ];
        ++$self->{start};    # oops, should go back to 0 when reaching the capacity
        --$self->{size};
        return $item;
    }
}

# The model is an array. A command tells when it can be executed, and what has to be true.
package PushCommand {
    sub new ($class, $item) { bless { item => $item }, $class }

    sub check ($self, $model) { @$model < 3 }

    sub run ($self, $model, $queue) {
        $queue->push($self->{item});
        push @$model, $self->{item};
    }

    sub to_string ($self) { "push($self->{item})" }
}

package ShiftCommand {
    sub new ($class) { bless {}, $class }

    sub check ($self, $model) { @$model > 0 }

    sub run ($self, $model, $queue) {
        my $expected = shift @$model;
        main::is $queue->shift, $expected, 'first item' or die "Not the first item\n";
    }

    sub to_string ($self) { 'shift' }
}

my $commands = fc->commands([
    fc->nat(9)->map(sub ($n) { PushCommand->new($n) }),
    fc->constant(ShiftCommand->new),
]);

property 'behaves like an array' => [$commands], sub ($commands) {
    fc->model_run(sub { +{ model => [], real => Queue->new(3) } }, $commands);
    ok 1;
};

done_testing;
