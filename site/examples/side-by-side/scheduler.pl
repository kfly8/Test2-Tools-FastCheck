use v5.36;
use Test2::Tools::FastCheck;
use Future;
use List::Util qw(sum0);

sub save ($n) { Future->done($n) }

# Two increments at the same time
fc->assert(
    fc->property(
        fc->scheduler,
        fc->array(fc->nat(9), max_length => 5),
        sub ($s, $numbers) {
            my $total      = 0;
            my $save_later = $s->schedule_function(save => \&save);
            my $add        = sub ($n) {
                my $before = $total;
                return $save_later->($n)->on_done(sub ($saved) {
                    $total = $before + $saved;
                });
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
