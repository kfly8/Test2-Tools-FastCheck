# プロパティ {#properties}

```perl
property $name => \@arbitraries, $code, %parameters;
```

`$code` は arbitrary ごとに 1 つの値を受け取ります。アサーションが 1 つでも失敗するか、例外が発生すると、その回は失敗です。戻り値は無視されますが、少なくとも 1 つはアサーションを実行する必要があります。

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'repeat' => [ fc->string, fc->nat(5) ], sub ($text, $times) {
    my $repeated = $text x $times;
    is length $repeated, $times * length $text, 'length';
    like $repeated, qr/^\Q$text\E/, 'starts with the text' if $times > 0;
};

done_testing;
```

## 事前条件 {#preconditions}

`fc->pre` に渡した条件が偽なら、その回の値を破棄します。成功にも失敗にも数えず、新しい値でやり直します。

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'quotient and remainder' => [ fc->nat, fc->nat(100) ], sub ($x, $y) {
    fc->pre($y != 0);
    is int($x / $y) * $y + $x % $y, $x;
};

done_testing;
```

ほとんどの値を破棄することになるなら、`fc->integer(min => 1, max => 100)` のように最初から条件に合う値を生成しましょう。

## パラメーター {#parameters}

関数の後に指定します。よく使うものを紹介します。

| パラメーター | 説明 |
| --- | --- |
| `num_runs` | 実行回数。デフォルトは 100 回 |
| `seed`, `path`, `end_on_failure` | [失敗を再現する](/ja/guide/failures#replay-it) |
| `examples` | 最初に試す値 |
| `verbose` | `1` で失敗した値をすべて、`2` で全実行結果を表示 |
| `plugins` | [設定](/ja/guide/configuration#plugins)を参照 |

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'reverse twice' => [ fc->string ], sub ($text) {
    is scalar reverse(scalar reverse $text), $text;
}, num_runs => 500, examples => [ [''], ['level'] ];

done_testing;
```

`examples` にはリストのリストを渡します。各リストには arbitrary ごとに 1 つずつ値を指定します。これらの実行も `num_runs` に含まれます。

## 受け取った値を変更しない {#leave-the-values-as-they-are}

プロパティの中で、受け取った配列、ハッシュ、オブジェクトを変更しないでください。それらを起点に [shrink](/ja/guide/failures#shrinking) するため、変更すると処理が終わらなくなることがあります。`my @copy = @$numbers` のようにコピーを作って操作してください。

## Test2 を使わない場合 {#without-test2}

`fc->assert` はプロパティが失敗するとレポートを添えて例外を投げ、成功すると何もしません。この場合、関数はアサーションを呼ぶ代わりに真偽値を返せます。

```perl run
use v5.36;
use Test2::Tools::FastCheck;

fc->assert(fc->property(fc->nat, fc->nat, sub ($x, $y) { $x + $y >= $x }));
say 'No counterexample';

my $details = fc->check(fc->property(fc->nat, sub ($x) { $x < 1000 }));
say 'Counterexample of the second one: ', fc->stringify($details->{counterexample});
```

`fc->check` は例外を投げず、実行結果の詳細を返します。
