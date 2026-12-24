package mro;

use v5.36;

# zeroperl cannot load the original, written in C

our $VERSION = '1.29';

sub import { }

# Depth-first, as Perl does by default
sub get_linear_isa ($class, @) {
    no strict 'refs';
    my %seen;
    return [ grep { !$seen{$_}++ } $class, map { @{ get_linear_isa($_) } } @{"${class}::ISA"} ];
}

1;
