use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

# Percent-encoding, as found in URLs
sub encode ($text) {
    utf8::encode($text);
    return $text =~ s/([^A-Za-z0-9._~-])/sprintf '%%%02X', ord $1/ger;
}

sub decode ($text) {
    $text =~ s/%([0-9A-F]{2})/chr hex $1/ge;
    utf8::decode($text);
    return $text;
}

property 'decode is the opposite of encode' => [ fc->string(unit => 'grapheme') ], sub ($text) {
    like encode($text), qr/^[A-Za-z0-9._~%-]*$/, 'only safe characters';
    is decode(encode($text)), $text, 'same text';
};

done_testing;
