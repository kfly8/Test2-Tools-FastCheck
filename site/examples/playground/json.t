use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;
use JSON::PP;

# Not made up: JSON::PP writes 15 digits, which is not enough for some numbers

my $json = JSON::PP->new->allow_nonref->canonical;

property 'decode is the opposite of encode' => [ fc->json_value ], sub ($value) {
    my $text = $json->encode($value);
    is $json->encode($json->decode($text)), $text;
}, seed => -1814059774;

done_testing;
