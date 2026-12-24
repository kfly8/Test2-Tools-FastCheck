requires 'perl', '5.036';

on 'configure' => sub {
    requires 'Module::Build::Tiny', '0.035';
};

requires 'Test2::API', '1.302190';

# Core modules, but packaged separately by some distributions
requires 'JSON::PP', '4.07';
requires 'Math::BigInt', '1.999';
requires 'Time::Piece';

on 'test' => sub {
    requires 'Test2::V0', '0.000147';
};

# What t/async covers. Its tests are skipped when they are not installed: using the distribution, or
# installing it, does not require any of them.
on 'develop' => sub {
    requires 'AnyEvent';
    requires 'AnyEvent::Future';
    requires 'Coro';
    requires 'EV';
    requires 'Future', '0.49';
    requires 'Future::AsyncAwait', '0.66';
    requires 'Future::IO';
    requires 'Future::Mojo';
    requires 'IO::Async';
    requires 'Mojolicious', '9.0';
    requires 'Promise::ES6';
    requires 'Promise::XS';
    requires 'Promises';
};
