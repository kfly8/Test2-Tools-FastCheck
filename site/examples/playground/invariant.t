use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

sub truncate_text ($text, $max_length) {
    return $text if length $text <= $max_length;
    return substr($text, 0, $max_length - 3) . '...';
}

property 'never longer than requested' => [ fc->string, fc->nat(20) ], sub ($text, $max_length) {
    ok length(truncate_text($text, $max_length)) <= $max_length;
};

property 'does not touch short texts' => [ fc->string(max_length => 5) ], sub ($text) {
    is truncate_text($text, 5), $text;
};

done_testing;
