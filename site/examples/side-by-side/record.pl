use v5.36;
use Test2::Tools::FastCheck;

# An array reference keeps the order of the keys, as in JavaScript
my $order = fc->record([
    code   => fc->string_matching(qr/^[A-Z]{2}-\d{4}$/),
    amount => fc->integer(min => 0, max => 100_000),
    coupon => fc->option(fc->integer(min => 1, max => 500)),
]);

sub to_pay ($o) { $o->{amount} - ($o->{coupon} // 0) }    # oops, can be negative

fc->assert(fc->property($order, sub ($o) { to_pay($o) >= 0 }), seed => 2024);
