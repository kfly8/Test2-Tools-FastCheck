use v5.36;
use Test2::Tools::FastCheck;

sub contains ($text, $pattern) { index($text, $pattern) > 0 }    # oops, should be >= 0

fc->assert(
    fc->property(fc->string, fc->string, fc->string, sub ($a, $b, $c) {
        contains($a . $b . $c, $b)
    }),
    seed => 7
);
