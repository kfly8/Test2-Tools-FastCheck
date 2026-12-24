use v5.36;
use Test2::Tools::FastCheck;
use List::Util qw(max);

my $tree = fc->letrec(sub ($tie) {
    return {
        tree => fc->oneof(
            { depth_size => 'small', with_cross_shrink => 1 },
            fc->nat(9),
            $tie->('node'),
        ),
        node => fc->tuple($tie->('tree'), $tie->('tree')),
    };
})->{tree};

sub depth ($t) {
    return 0 if !ref $t;
    return 1 + max(map { depth($_) } @$t);
}

fc->assert(
    fc->property($tree, sub ($t) { depth($t) < 3 }),
    seed => 5
);
