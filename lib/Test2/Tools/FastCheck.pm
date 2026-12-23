package Test2::Tools::FastCheck;
use v5.36;

our $VERSION = "0.01";

use Exporter 'import';
use Test2::API ();
use Test2::Tools::FastCheck::API;
use Test2::Tools::FastCheck::Precondition qw(is_precondition_failure);
use Test2::Tools::FastCheck::Property ();
use Test2::Tools::FastCheck::Reporter qw(default_report_message);
use Test2::Tools::FastCheck::Runner ();
use Test2::Util::Facets2Legacy ();

our @EXPORT = qw(fc property);

sub fc () { 'Test2::Tools::FastCheck::API' }

sub property ($name, $arbs, $code, @params) {
    my $ctx = Test2::API::context();
    my $ok  = eval { _property($ctx, $name, $arbs, $code, @params) };
    if (!defined $ok) {
        my $error = $@;
        $ctx->release;
        die $error;
    }
    $ctx->release;
    return $ok;
}

sub _property ($ctx, $name, $arbs, $code, @params) {
    Test2::Tools::FastCheck::Util::fail('property expects an array reference of arbitraries') unless ref $arbs eq 'ARRAY';
    my $num_assertions = 0;
    my $property = Test2::Tools::FastCheck::Property::property(@$arbs, sub (@values) {
        my ($died, $error);
        # Assertions of the runs are kept away from the output of the test
        my $events = Test2::API::intercept(sub {
            local $@;
            $died = !eval { $code->(@values); 1 };
            $error = $@;
        });
        my @facets = map { $_->facet_data } @$events;
        $num_assertions += grep { $_->{assert} } @facets;
        die $error if $died && is_precondition_failure($error);
        return 1 unless $died || grep { Test2::Util::Facets2Legacy::causes_fail($_) } @facets;
        my @diagnostics = (_diagnostics(@facets), $died ? "$error" : ());
        die join("\n", map { s/\s+\z//r } @diagnostics) . "\n";
    });
    my $details = Test2::Tools::FastCheck::Runner::check($property, @params);
    if ($details->{failed}) {
        $ctx->fail($name, default_report_message($details));
        return 0;
    }
    if (!$num_assertions) {
        $ctx->fail($name, 'No assertions have been executed by the property (its return value is ignored)');
        return 0;
    }
    $ctx->pass($name);
    return 1;
}

# What went wrong during a run, given the facets of its events
sub _diagnostics (@events) {
    return map {
        my $facets   = $_;
        my @children = @{ $facets->{parent}{children} // [] };
        my @infos    = map { $_->{details} } grep { length($_->{details} // '') } @{ $facets->{info} // [] };
        if (Test2::Util::Facets2Legacy::causes_fail($facets)) {
            my @nested = _diagnostics(@children);
            @nested ? @nested : (_describe_failure($facets), @infos, map { $_->{details} // () } @{ $facets->{errors} // [] });
        }
        # ok() and Test::More emit their diagnostics separately. The ones only
        # telling where it failed would repeat _describe_failure.
        elsif (!$facets->{assert} && !@children && grep { $_->{debug} } @{ $facets->{info} // [] }) {
            grep { !/\A\s*Failed test\b.*\bat .+ line \d+\.\s*\z/s } @infos;
        }
        else { () }
    } @events;
}

sub _describe_failure ($facets) {
    return () unless $facets->{assert};
    my $name  = $facets->{assert}{details} // '';
    my $frame = $facets->{trace}{frame};
    return 'Failed assertion' . (length $name ? " '$name'" : '') . ($frame ? " at $frame->[1] line $frame->[2]." : '');
}

1;
