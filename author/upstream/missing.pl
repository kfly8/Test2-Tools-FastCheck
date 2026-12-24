use v5.36;
use FindBin;
use lib "$FindBin::Bin/../../lib";

# Reads the API of fast-check on STDIN, prints what the port does not have, both as JSON:
#   { "functions": { "array": ["minLength", ...] }, "classes": { "Arbitrary": ["filter", ...] } }

use JSON::PP ();
use Test2::Tools::FastCheck;

my $BOGUS = 'not_a_constraint';

# What comes before the constraints, for the functions which cannot be called without it
my $integer   = fc->integer;
my %ARGUMENTS = (
    assert                     => [ fc->property($integer, sub { 1 }) ],
    array                      => [$integer],
    commands                   => [ [$integer] ],
    dictionary                 => [ fc->string, $integer ],
    entity_graph               => [ {}, {} ],
    interrupt_after_time_limit => [1000],
    iterator                   => [$integer],
    mixed_case                 => [ fc->string ],
    option                     => [$integer],
    record                     => [ {} ],
    sample                     => [$integer],
    scheduler_for              => [ [] ],
    shuffled_subarray          => [ [] ],
    sparse_array               => [$integer],
    statistics                 => [ $integer, sub { 'any' } ],
    string_matching            => [ qr/a/ ],
    subarray                   => [ [] ],
    unique_array               => [$integer],
);

sub perl_name ($name) {
    return $name =~ s/IPv/IpV/r =~ s/NaN/Nan/r =~ s/(?<=.)([A-Z])/_\l$1/gr;
}

# An unknown constraint is always an error, giving undef to a known one is the same as not giving it
sub accepts ($method, $constraint) {
    my @arguments   = @{ $ARGUMENTS{$method} // [] };
    my %constraints = ($constraint => undef);

    my $is_ok = eval {
        $method eq 'oneof' ? fc->oneof(\%constraints, $integer) : fc->$method(@arguments, %constraints);
        1;
    };

    return !!1 if $is_ok;
    return !!0 if $@ =~ /received an unknown constraint '\Q$constraint\E'/;
    die "Cannot tell if fc->$method accepts '$constraint', complete \%ARGUMENTS in $0: $@";
}

my $api     = JSON::PP->new->utf8->decode(do { local $/; <STDIN> });
my %missing = (functions => [], constraints => []);

for my $name (sort keys %{ $api->{functions} }) {
    my $method = perl_name($name);

    if (!fc->can($method)) {
        push @{ $missing{functions} }, $name;
        next;
    }

    my @constraints = @{ $api->{functions}{$name} } or next;

    # Without this, a function ignoring what it does not know would look complete
    if (accepts($method, $BOGUS)) {
        die "fc->$method does not reject unknown constraints\n";
    }

    push @{ $missing{constraints} }, map { "$name.$_" } grep { !accepts($method, perl_name($_)) } @constraints;
}

for my $class (sort keys %{ $api->{classes} }) {
    my $package = "Test2::Tools::FastCheck::$class";

    push @{ $missing{functions} },
         map { "$class#$_" } grep { !$package->can(perl_name($_)) } @{ $api->{classes}{$class} };
}

print JSON::PP->new->utf8->canonical->pretty->encode(\%missing);
