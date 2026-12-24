package Storable;

use v5.36;

# zeroperl cannot load the original, written in C. Only dclone is available.

use Exporter 'import';
use Scalar::Util qw(blessed reftype);

our $VERSION   = '3.37';
our @EXPORT_OK = qw(dclone);

sub dclone ($value) {
    my $type = reftype $value // return $value;
    my $copy;

    if ($type eq 'HASH') {
        $copy = { map { $_ => dclone($value->{$_}) } keys %$value };
    } elsif ($type eq 'ARRAY') {
        $copy = [ map { dclone($_) } @$value ];
    } else {
        return $value;
    }

    my $class = blessed $value;
    return defined $class ? bless $copy, $class : $copy;
}

1;
