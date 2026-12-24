use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

# Position of a number in a sorted list, or -1
sub binary_search ($numbers, $target) {
    my ($low, $high) = (0, $#$numbers);

    while ($low < $high) {    # oops, should be <=
        my $middle = int(($low + $high) / 2);
        return $middle if $numbers->[$middle] == $target;

        if ($numbers->[$middle] < $target) {
            $low = $middle + 1;
        } else {
            $high = $middle - 1;
        }
    }

    return -1;
}

my $sorted_numbers =
    fc->unique_array(fc->nat(50))->map(sub ($numbers) { [ sort { $a <=> $b } @$numbers ] });

property 'finds the same as a loop' => [ $sorted_numbers, fc->nat(50) ], sub ($numbers, $target) {
    my ($expected) = grep { $numbers->[$_] == $target } 0 .. $#$numbers;
    is binary_search($numbers, $target), $expected // -1;
};

done_testing;
