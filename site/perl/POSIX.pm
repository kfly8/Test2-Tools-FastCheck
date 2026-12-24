package POSIX;

use v5.36;

# zeroperl cannot load the original, written in C. These are the functions useful to the examples.

use Exporter 'import';

our @EXPORT = qw(ceil floor fmod INT_MAX INT_MIN DBL_MAX DBL_MIN);

use constant {
    INT_MAX => 2147483647,
    INT_MIN => -2147483648,
    DBL_MAX => 1.7976931348623157e308,
    DBL_MIN => 2.2250738585072014e-308,
};

sub floor ($x) {
    my $int = int $x;
    return $int > $x ? $int - 1 : $int;
}

sub ceil ($x) {
    my $int = int $x;
    return $int < $x ? $int + 1 : $int;
}

# Exact, whatever the magnitude of the operands
sub fmod ($x, $y) {
    my ($rest, $divisor) = (abs $x, abs $y);
    return 9 ** 9 ** 9 - 9 ** 9 ** 9 if $divisor == 0 || $rest == 9 ** 9 ** 9;

    while ($rest >= $divisor) {
        my $step = $divisor;
        $step *= 2 while $step * 2 <= $rest;
        $rest -= $step;
    }

    return $x < 0 ? -$rest : $rest;
}

1;
