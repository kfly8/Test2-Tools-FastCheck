package Compare;

use v5.36;

# Same as ../.vitepress/theme/perl/compare.js, but for the port

use JSON::PP ();
use Playground;    # first, it makes it possible to load Test2
use ParityCanon;
use ParityCases;
use Test2::Tools::FastCheck;
use Test2::Tools::FastCheck::Arbitrary::String ();
use Test2::Tools::FastCheck::Precondition ();

my $MAX_CALLS = 400;
my $JSON      = JSON::PP->new->canonical->ascii->allow_nonref;

# The strings favoured by the port are not the ones favoured by fast-check
sub use_strings_of_javascript () {
    Test2::Tools::FastCheck::Arbitrary::String::set_dangerous_strings(qw(
        __defineGetter__ __defineSetter__ __lookupGetter__ __lookupSetter__ __proto__ constructor
        hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf
        apply arguments bind call caller length name prototype key ref
    ));
}

# $targets: [ { name => ..., ignore_repeated => ... }, ... ]
sub run ($seed, $num_runs, $targets) {
    $| = 1;
    use_strings_of_javascript();
    my %cases = parity_cases();

    for my $target (@$targets) {
        my $name   = $target->{name};
        my $result = eval {
            compare_one($cases{$name}, $target->{ignore_repeated}, $seed, $num_runs);
        } // { error => "$@" };

        print "\x1e", $JSON->encode({ name => $name, %$result }), "\n";
    }
}

sub compare_one ($case, $ignore_repeated, $seed, $num_runs) {
    my ($builder, $view) = ref $case eq 'ARRAY' ? @$case : ($case, sub ($v) { $v });
    my $arb = $builder->();

    my @samples;
    fc->check(
        fc->property($arb, sub ($value) { push @samples, canon($view->($value)); return }),
        seed     => $seed,
        num_runs => $num_runs
    );

    my $last;
    my $num_calls = 0;

    # Fails one time out of three, whatever the values are
    my $property = fc->property($arb, sub ($value) {
        die Test2::Tools::FastCheck::Precondition->new(1) if ++$num_calls > $MAX_CALLS;

        my $text = canon($view->($value));
        return 1
            if fc->hash($text) % 3 != 0 || $ignore_repeated && defined $last && $text eq $last;

        $last = $text;
        return 0;
    });
    my $details = fc->check($property, seed => $seed);

    return {
        samples => \@samples,
        shrunk  => {
            num_runs    => $details->{num_runs},
            num_shrinks => $details->{num_shrinks},
            path        => $details->{counterexample_path},
            last        => $last,
        },
    };
}

1;
