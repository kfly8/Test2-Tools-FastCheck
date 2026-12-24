use v5.36;
use Future;
use List::Util qw(sum0);
use Test2::Tools::FastCheck;

# Two increments at the same time
fc->assert(
    fc->property(
        fc->scheduler,
        fc->array(fc->nat(9), max_length => 5),
        sub ($s, $numbers) {
            my $total = 0;
            my $save  = $s->schedule_function(save => sub ($n) { Future->done($n) });
            my $add   = sub ($n) {
                my $before = $total;
                return $save->($n)->on_done(sub ($saved) { $total = $before + $saved });
            };

            my @running;
            for my $n (@$numbers) {
                push @running, $add->($n);
                $s->wait_next(1)->get if $n % 2 == 0;
            }
            $s->wait_idle->get;
            return $total == sum0(@$numbers);
        }
    ),
    seed => 7
);
