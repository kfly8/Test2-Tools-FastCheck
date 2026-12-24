use v5.36;
use lib 't/lib';
use AsyncSuite;
use Test2::V0;
use Test2::Tools::FastCheck;
use Time::HiRes ();

# EV does not wake up when it receives a signal, contrary to the other event loops

load_or_skip('EV', 'AnyEvent');
is AnyEvent::detect(), 'AnyEvent::Impl::EV', 'event loop';

my $never_ends = fc->property(fc->nat, sub ($n) { AnyEvent->condvar });

my $start = Time::HiRes::time();
my $d     = fc->check($never_ends, plugins => [ fc->timeout(30) ], end_on_failure => 1);
is $d->{error_instance}, 'Property timeout: exceeded limit of 30 milliseconds', 'timeout';
ok Time::HiRes::time() - $start < 5, 'on time';

like dies { fc->check($never_ends, plugins => [ fc->interrupt_after_time_limit(30) ]) },
     qr/Property interrupted after 0 tests/, 'interrupt_after_time_limit';

# The alarm of the test itself is still there
my $alarms       = 0;
local $SIG{ALRM} = sub { ++$alarms };
Time::HiRes::alarm(0.2);
fc->check($never_ends, plugins => [ fc->timeout(20) ], end_on_failure => 1);
is $alarms, 0, 'not triggered by ours';
Time::HiRes::sleep(0.05) for 1 .. 10;
is $alarms, 1, 'still triggered';

done_testing;
