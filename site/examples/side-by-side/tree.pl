use v5.36;
use List::Util qw(max);
use Test2::Tools::FastCheck;

my $tree = fc->letrec(sub ($tie) {
    return {
        tree => fc->oneof({ depth_size => 'small', with_cross_shrink => 1 }, fc->nat(9), $tie->('node')),
        node => fc->tuple($tie->('tree'), $tie->('tree')),
    };
})->{tree};

sub depth ($t) { ref $t ? 1 + max(map { depth($_) } @$t) : 0 }

fc->assert(fc->property($tree, sub ($t) { depth($t) < 3 }), seed => 5);
