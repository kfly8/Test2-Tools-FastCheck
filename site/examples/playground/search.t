use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;
use Future;

package SearchBox {
    sub new ($class, $search) { bless { search => $search, results => undef }, $class }

    # Called whenever the query changes
    sub type ($self, $query) {
        return $self->{search}->($query)->on_done(sub ($results) {
            $self->{results} = $results;
        });
    }
}

property 'shows the results of the last query' => [
    fc->scheduler, fc->array(fc->constant_from('perl', 'raku'), min_length => 1)
], sub ($scheduler, $queries) {
    # The searches end in any order
    my $search = $scheduler->schedule_function(search => sub ($query) { Future->done("about $query") });
    my $box    = SearchBox->new($search);
    my @typed  = map { $box->type($_) } @$queries;

    $scheduler->wait_idle->get;
    is $box->{results}, "about $queries->[-1]", 'results';
};

done_testing;
