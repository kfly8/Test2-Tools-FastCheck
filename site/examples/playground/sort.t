use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'sorts numbers' => [ fc->array(fc->nat) ], sub ($numbers) {
    my @sorted = sort @$numbers;    # oops, sorts them as strings: use { $a <=> $b }

    for my $i (1 .. $#sorted) {
        ok $sorted[ $i - 1 ] <= $sorted[$i], "$sorted[$i - 1] comes before $sorted[$i]";
    }

    is scalar @sorted, scalar @$numbers, 'same length';
};

done_testing;
