use v5.36;
use Test2::Tools::FastCheck;

my $user = fc->record({
    id    => fc->uuid(version => 4),
    email => fc->email_address,
    age   => fc->option(fc->integer(min => 0, max => 120)),
    tags  => fc->unique_array(fc->constant_from('admin', 'editor', 'guest')),
});

say fc->stringify($_) for fc->sample($user, 5);

say '';
say 'How often is there an age?';
fc->log_statistics(fc->statistics($user, sub ($u) { defined $u->{age} ? 'age' : 'none' }));
