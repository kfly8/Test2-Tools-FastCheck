requires 'perl', '5.036';

requires 'Test2::API', '1.302190';

# Core modules, but packaged separately by some distributions
requires 'JSON::PP', '4.07';
requires 'Math::BigInt', '1.999';
requires 'Time::Piece';

on 'test' => sub {
    requires 'Test2::V0', '0.000147';
};

on 'develop' => sub {
    # The output depends on the version: format everything again when changing it
    requires 'Perl::Tidy', '== 20260204';
};
