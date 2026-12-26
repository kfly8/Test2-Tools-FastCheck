# 関数とその他の値 {#functions-and-other-values}

## 関数 {#functions}

`fc->func` は純粋関数を生成します。同じ引数には常に同じ値を返します。呼び出しの履歴は反例と一緒に表示されます。

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'map and grep can be swapped' => [ fc->array(fc->nat), fc->func(fc->nat), fc->func(fc->boolean) ],
    sub ($numbers, $transform, $is_kept) {
        my @grep_first = map { $transform->($_) } grep { $is_kept->($_) } @$numbers;
        my @map_first  = grep { $is_kept->($_) } map { $transform->($_) } @$numbers;
        is \@grep_first, \@map_first;
    };

done_testing;
```

`fc->compare_func` は `sort` に使える比較関数を、`fc->compare_boolean_func` は第 1 引数が第 2 引数より前に来るかどうかを返す関数を生成します。

## 必要なときに値を生成する {#values-requested-on-the-way}

`fc->gen` を使うと、テストの途中で必要になった値をその場で生成できます。ある値が別の値に依存する場合でも `chain` は不要です。

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'substr' => [ fc->gen ], sub ($g) {
    my $text   = $g->(string => min_length => 1);
    my $offset = $g->(nat => length($text) - 1);
    my $length = $g->(fc->nat(5));

    ok index($text, substr $text, $offset, $length) >= 0;
};

done_testing;
```

## イテレーター {#iterators}

```perl run
use v5.36;
use Test2::Tools::FastCheck;

my ($iterator) = fc->sample(fc->iterator(fc->nat(9)), 1);
say join ' ', $iterator->take(10);
```

## ログ {#logs}

`fc->context` はログを記録するオブジェクトを返します。表示されるのは反例のログだけです。

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'never above 100' => [ fc->context, fc->array(fc->nat(60)) ], sub ($ctx, $numbers) {
    my $total = 0;

    for my $number (@$numbers) {
        $total += $number;
        $ctx->log("total: $total");
    }

    ok $total <= 100;
};

done_testing;
```
