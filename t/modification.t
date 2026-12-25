use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;
use Scalar::Util qw(refaddr);

# The code receiving generated arrays and hashes may modify them: the shrinking ends, and gives the
# same results as with code working on copies. Not in fast-check.

# A failing test instead of an endless one
alarm 120;

sub outcome ($property) {
    my $details = fc->check($property, seed => 7);
    return [ @{$details}{ qw(failed num_runs num_shrinks counterexample counterexample_path) } ];
}

subtest 'property' => sub {
    my $arb    = fc->array(fc->nat(9));
    my $copied = outcome(fc->property($arb, sub ($numbers) { [ @$numbers, 99 ]->@* < 4 }));

    is(outcome(fc->property($arb, sub ($numbers) { push @$numbers, 99; @$numbers < 4 })),
        $copied, 'push');

    is($copied->[3], [ [ 0, 0, 0 ] ], 'the counterexample is the value before the modifications');

    my $aliasing = sub { my $length = @{ $_[0] }; $_[0] = undef; return $length < 3 };
    is(outcome(fc->property($arb, $aliasing))->[3], [ [ 0, 0, 0 ] ], 'aliases of @_');
};

subtest 'nested containers' => sub {
    my $arb = fc->record({ lines => fc->array(fc->array(fc->nat(9))) });

    my $untouched = outcome(fc->property($arb, sub ($doc) { @{ $doc->{lines} } < 2 }));

    my $modified = fc->property($arb, sub ($doc) {
        my $lines = @{ $doc->{lines} };
        push @$_, 1 for @{ $doc->{lines} };
        push @{ $doc->{lines} }, [2];
        $doc->{extra} = delete $doc->{lines};
        return $lines < 2;
    });

    is(outcome($modified), $untouched);
};

subtest 'functions of map, chain and filter' => sub {
    my $arb       = fc->array(fc->nat(9));
    my $predicate = sub ($numbers) { @$numbers < 4 };

    my $appending = sub ($numbers) { push @$numbers, 99; return $numbers };
    my $mapped    = outcome(fc->property($arb->map($appending), $predicate));
    is(
        $mapped,
        outcome(fc->property($arb->map(sub ($numbers) { [ @$numbers, 99 ] }), $predicate)),
        'map'
    );

    my $chained = outcome(
        fc->property($arb->chain(sub ($numbers) { push @$numbers, 99; fc->constant($numbers) }), $predicate)
    );
    is($chained->[3], $mapped->[3], 'chain');

    my $filtered = outcome(fc->property($arb->filter(sub ($numbers) { push @$numbers, 99; 1 }), $predicate));
    is($filtered, outcome(fc->property($arb->filter(sub { 1 }), $predicate)), 'filter');
};

subtest 'gen' => sub {
    my $gen = sub ($modify) {
        fc->property(fc->gen, sub ($g) {
            my $numbers = $g->(sub { fc->array(fc->nat(9)) });
            my $length  = @$numbers;
            push @$numbers, 99 if $modify;
            return $length < 3;
        });
    };
    my @details = map { fc->check($gen->($_), seed => 7) } 0, 1;
    my @shown   = map { fc->stringify($_->{counterexample}[0]) } @details;

    is($shown[1], $shown[0], 'same counterexample as without modification');
    is($details[1]{num_shrinks}, $details[0]{num_shrinks});
    like($shown[0], qr/\A\[\[\d+,\d+,\d+/, 'the failure comes from the predicate');
};

subtest 'what is not copied' => sub {
    my $shared = [];
    my $object = bless {}, 'My::Object';
    my @received;

    fc->assert(
        fc->property(fc->constant($shared), fc->constant($object), sub { @received = @_; 1 }),
        num_runs => 1
    );

    is(refaddr($received[0]), refaddr($shared), 'constant');
    is(refaddr($received[1]), refaddr($object), 'object');
};

subtest 'what the copies keep' => sub {
    my $arb = fc->array(fc->nat(9))->map(sub ($numbers) { +{ first => $numbers, again => $numbers } });
    my @received;

    fc->assert(fc->property($arb, sub ($pair) { push @received, $pair; 1 }), num_runs => 1);
    is(refaddr($received[0]{first}), refaddr($received[0]{again}), 'shared references');

    my $sparse = fc->sparse_array(fc->nat, min_num_elements => 1, size => 'small');
    my @holes;

    fc->assert(
        fc->property(fc->clone($sparse, 2), sub ($pair) {
            my $array = $pair->[0];
            push @holes, scalar grep { !exists $array->[$_] } 0 .. $#$array;
            1;
        }),
        seed     => 7,
        num_runs => 20
    );
    ok((grep { $_ > 0 } @holes), 'holes of sparse arrays');

    my @printed;
    my $graph = fc->entity_graph(
        { user => { id     => fc->nat(9) } },
        { user => { friend => { arity => '1', type => 'user' } } }
    );

    fc->assert(fc->property($graph, sub ($g) { push @printed, fc->stringify($g); 1 }), num_runs => 5);
    like($printed[-1], qr/<user#\d+>/, 'how an entity gets printed');
};

done_testing;
