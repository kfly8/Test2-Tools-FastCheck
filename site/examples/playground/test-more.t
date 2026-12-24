use v5.36;
use Test::More;
use Test2::Tools::FastCheck;

property 'join, then split' => [
    fc->array(fc->string_matching(qr/^[^,]+$/), min_length => 1)
], sub ($words) {
    is_deeply [ split /,/, join(',', @$words) ], $words;
};

done_testing;
