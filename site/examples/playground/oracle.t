use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

# Position of a number in a sorted list, or -1
sub binary_search ($xs, $x) {
    my ($low, $high) = (0, $#$xs);

    while ($low < $high) {    # oops, should be <=
        my $middle = int(($low + $high) / 2);
        return $middle if $xs->[$middle] == $x;

        if ($xs->[$middle] < $x) {
            $low = $middle + 1;
        } else {
            $high = $middle - 1;
        }
    }

    return -1;
}

my $sorted = fc->unique_array(fc->nat(50))->map(sub ($xs) { [ sort { $a <=> $b } @$xs ] });

property 'finds the same as a loop' => [ $sorted, fc->nat(50) ], sub ($xs, $x) {
    my ($expected) = grep { $xs->[$_] == $x } 0 .. $#$xs;
    is binary_search($xs, $x), $expected // -1;
};

done_testing;
