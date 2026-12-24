use v5.36;
use Test2::Tools::FastCheck;

fc->assert(
    fc->property(fc->array(fc->nat), sub ($xs) {
        my @sorted = sort @$xs;    # oops, sorts them as strings
        return !grep { $sorted[ $_ - 1 ] > $sorted[$_] } 1 .. $#sorted;
    }),
    seed => 42
);
