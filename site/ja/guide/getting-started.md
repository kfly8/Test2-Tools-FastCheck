# はじめに {#getting-started}

Test2::Tools::FastCheck は、手で選んだいくつかの例に限らず、*どんな入力でも*ある性質が成り立つかを検証します。JavaScript のライブラリ [fast-check](https://fast-check.dev/) を Perl に移植したものです。このテスト手法について詳しくは、fast-check のドキュメントをご覧ください。

- [プロパティベーステストとは](https://fast-check.dev/docs/introduction/what-is-property-based-testing/)
- [プロパティベーステストを使う理由](https://fast-check.dev/docs/introduction/why-property-based/)

## インストール {#install}

Perl 5.36 以降が必要です。

```sh
cpanm Test2::Tools::FastCheck
```

## 最初のプロパティを書く {#write-a-first-property}

検証したい性質を「プロパティ」と呼びます。プロパティには名前、値を生成する *arbitrary* のリスト、関数を指定します。各 arbitrary が引数の値を生成し、関数は 100 回呼び出されます。関数の中にはいつもどおりアサーションを書きます。

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

sub encode ($text) { $text =~ s/([^A-Za-z0-9])/sprintf '%%%02X', ord $1/ger }
sub decode ($text) { $text =~ s/%([0-9A-F]{2})/chr hex $1/ger }

property 'decode is the opposite of encode' => [ fc->string ], sub ($text) {
    is decode(encode($text)), $text;
};

done_testing;
```

何回実行しても、テスト結果にはプロパティごとに 1 件のアサーションが出力されます。

このサイトのサンプルは編集して実行できます。デフォルトでは文字列に ASCII 文字だけを使います。ほかの文字でもテストは通るでしょうか。`fc->string` を `fc->string(unit => 'grapheme')` に変えて再実行してみてください。

## 何を検証するか {#what-to-check}

関数に渡される値は事前にわからないので、あらかじめ用意した期待値とは比較できません。代わりに、次のような性質が成り立つかを考えてみましょう。

| 着眼点 | 例 |
| --- | --- |
| 逆の操作で元に戻る | `decode(encode($x))` が `$x` と等しい |
| 操作の前後で変わらないものがある | ソートしてもリストの長さは変わらない |
| 2 回実行しても 1 回と同じ結果になる | `trim(trim($x))` が `trim($x)` と等しい |
| 別の方法でも同じ結果が得られる | 高速な実装と素朴な実装の結果が一致する |
| 例外が発生しない | ユーザーが何を入力しても処理が異常終了しない |

ほとんどの例は[プレイグラウンド](/ja/playground)でコード全体を試せます。

## Test::More で使う {#with-test-more}

`property` は Test2 を通じてアサーションを出力します。Test::More をはじめ、Test2 ベースのツールならどれでも使えます。

```perl run
use v5.36;
use Test::More;
use Test2::Tools::FastCheck;

property 'uc does not change the length' => [ fc->string ], sub ($text) {
    cmp_ok length(uc $text), '==', length $text;
};

done_testing;
```

この性質はすべての文字で成り立つわけではありません。`fc->string(unit => fc->constant_from('s', "\xdf"))` を試してみてください。2 つ目の候補はドイツ語の ß です。
