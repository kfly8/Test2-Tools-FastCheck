# arbitrary を組み合わせる {#combining-arbitraries}

既存の arbitrary を組み合わせて、テスト対象に合った arbitrary を作れます。組み合わせても shrink は機能します。

## map {#map}

生成した値を変換します。

```perl samples
fc->tuple(fc->nat(23), fc->nat(59))->map(sub ($t) { sprintf '%02d:%02d', @$t })
```

## filter {#filter}

条件に合う値だけを残します。条件を満たすまで値を生成し直すので、できるだけ `map` を使いましょう。

```perl samples
fc->nat(100)->filter(sub ($n) { $n % 3 != 0 })
```

## chain {#chain}

最初に生成した値を使って、次の arbitrary を決めます。この例では配列と、その配列の有効な添字を 1 つ生成します。

```perl samples
fc->array(fc->nat(9), min_length => 1)->chain(sub ($numbers) {
    fc->tuple(fc->constant($numbers), fc->nat($#$numbers))
})
```

## 候補から選ぶ {#choices}

```perl samples
fc->constant_from('red', 'green', 'blue')
```

shrink すると先頭の値に近づくので、最も単純な値を先頭に置きます。

```perl samples
fc->oneof(fc->nat, fc->string)
```

```perl samples
fc->oneof({ weight => 5, arbitrary => fc->nat }, { weight => 1, arbitrary => fc->constant('rare') })
```

ときどき `undef` を生成するには、次のようにします。

```perl samples
fc->option(fc->nat(9))
```

## 再帰的な構造 {#recursive-structures}

`fc->letrec` で arbitrary に名前を付けると、互いに参照できます。`$tie->('tree')` は `tree` という名前の arbitrary を指します。

```perl samples
fc->letrec(sub ($tie) {
    return {
        tree => fc->oneof({ depth_size => 'small' }, $tie->('leaf'), $tie->('node')),
        node => fc->record({ left => $tie->('tree'), right => $tie->('tree') }),
        leaf => fc->nat(9),
    };
})->{tree}
```

`depth_size` と `max_depth` で再帰の深さを制御し、構造が際限なく大きくなるのを防ぎます。

`fc->memo` は数値で深さを制限します。自分自身を引数なしで呼び出すと、1 段下の階層を作ります。

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;
use List::Util qw(max);

my $nested;
$nested = fc->memo(sub ($n) {
    my $leaf = fc->nat(9);
    return $n <= 1 ? $leaf : fc->oneof($leaf, fc->tuple($nested->(), $nested->()));
});

sub depth ($value) { ref $value ? 1 + max(map { depth($_) } @$value) : 0 }

property 'two arrays in each other at most' => [ $nested->(3) ], sub ($value) {
    ok depth($value) <= 2;
};

done_testing;
```

## 互いに関連する値 {#values-linked-together}

`fc->entity_graph` は複数の種類のエンティティと、それらの間の参照を生成します。

```perl run
use v5.36;
use Test2::Tools::FastCheck;

my $graph = fc->entity_graph(
    { employee => { name => fc->string }, team => { name => fc->string } },
    {
        employee => { team => { arity => '1', type => 'team' } },
        team     => {},
    },
);

for my $sample (fc->sample($graph, 3)) {
    say scalar @{ $sample->{team} }, ' teams';
    say '  ', fc->stringify($_->{name}), ' works in ', fc->stringify($_->{team}{name}) for @{ $sample->{employee} };
}
```

## 新しい arbitrary を作る {#a-new-kind-of-arbitrary}

たいていは既存の arbitrary の組み合わせで十分です。足りない場合は [arbitrary の実装方法](/ja/reference#writing-an-arbitrary)をご覧ください。
