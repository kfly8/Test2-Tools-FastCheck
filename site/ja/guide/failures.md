# 失敗レポートの読み方 {#reading-a-failure}

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

sub average (@numbers) {
    my $sum = 0;
    $sum += $_ for @numbers;
    return $sum / @numbers;
}

property 'between the smallest and the largest' => [ fc->array(fc->integer) ], sub ($numbers) {
    my ($min, $max) = (sort { $a <=> $b } @$numbers)[ 0, -1 ];
    my $average = average(@$numbers);
    ok $min <= $average && $average <= $max;
}, seed => 42;

done_testing;
```

レポートの各項目を見てみましょう。

- **Counterexample** はプロパティが失敗する値（反例）です。ここでは `[[]]`、つまり引数は空の配列 1 つです。`average` でゼロ除算が起きます。
- **Shrunk** は最初に失敗した値を何回単純にできたかを示します。
- **Got error** は反例で起きたエラーです。ほかの回のアサーションは表示されません。
- **`{ seed => ..., path => ... }`** は同じ失敗を再現するためのパラメーターです。

## 反例を単純にする（shrink） {#shrinking}

最初に失敗した値だけを見ても、原因はなかなかわかりません。そこで失敗が見つかると、失敗する限り、より単純な値を試し続けます。この処理を shrink と呼びます。何をもって単純とするかは arbitrary ごとに決まっています。数値ならゼロに近づけ、文字列や配列なら短くします。

`verbose => 2` を指定すると、試した値がすべて表示されます。`x` は失敗、`v` は成功を示します。字下げされた行は、その上の失敗から導いた値です。

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'small' => [ fc->nat(1000) ], sub ($n) {
    ok $n < 50;
}, seed => 1, verbose => 2;

done_testing;
```

## 失敗を再現する {#replay-it}

実行のたびにシードは変わります。デバッガーなどで反例から直接始めたいときは、レポートの該当行をプロパティのパラメーターに貼り付けます。

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'small' => [ fc->nat(1000) ], sub ($n) {
    note "called with $n";
    ok $n < 50;
}, seed => 1, path => '0:1:0:0:1:1:0:0', end_on_failure => 1;

done_testing;
```

`seed` だけを指定すると、最初からすべての回を再現します。

修正したら `seed`、`path`、`end_on_failure` を削除してください。残しておくと毎回同じ値を試すため、新しい失敗を探せなくなります。反例は `examples => [ [ [] ] ]` として残せば、次回以降も検証できます。

## プロパティの中で計算した値 {#values-computed-by-the-property}

反例に含まれるのは生成された値だけです。そこから計算した値を確認するには、比較した両方の値を表示する `is` などを使います。`is $total, $expected, "total of $currency"` のように名前を付けると、どのアサーションが失敗したかがわかります。

## オブジェクトの表示 {#print-your-objects}

レポートでは値を Perl コードで表します。インスタンスの表示方法を指定するには、クラスに `FC_TO_STRING` を定義します。

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

package Point {
    sub new ($class, $x, $y) { bless { x => $x, y => $y }, $class }
    sub FC_TO_STRING ($self) { "Point($self->{x}, $self->{y})" }
}

my $point = fc->tuple(fc->nat, fc->nat)->map(sub ($t) { Point->new(@$t) });

property 'above the diagonal' => [$point], sub ($p) { ok $p->{x} <= $p->{y} };

done_testing;
```

`map` で作ったオブジェクトも同様です。`FC_TO_STRING` がなければ、生成元の値ではなくオブジェクト自体が表示されます。
