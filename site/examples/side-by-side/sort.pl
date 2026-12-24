use v5.36;
use Test2::Tools::FastCheck;

fc->assert(
    fc->property(fc->array(fc->nat), sub ($numbers) {
        my @sorted = sort @$numbers;    # oops, as strings
        !grep { $sorted[ $_ - 1 ] > $sorted[$_] } 1 .. $#sorted;
    }),
    seed => 42
);
