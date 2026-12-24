use v5.36;
use Test2::Tools::FastCheck;

sub show ($arb) {
    my @values = fc->sample($arb, seed => 1, num_runs => 4);
    say fc->stringify($_) for @values;
    say '';
}

show(fc->integer(min => -100, max => 100));
show(fc->array(fc->nat(99), min_length => 1, max_length => 5));
show(fc->uuid);
show(fc->email_address);
show(fc->web_url);
show(fc->string_matching(qr/^v\d\.\d+(-rc\d)?$/));
