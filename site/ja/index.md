---
layout: home
title: Perl のプロパティベーステスト
markdownStyles: false
---

<div class="landing">
<section class="landing-section">
<div class="landing-text">

# Perl の<wbr>プロパティ<wbr>ベーステスト {#property-based-testing-for-perl}

どんな入力でも成り立つはずの性質をテストに書きます。Test2::Tools::FastCheck はその性質が成り立たない入力を探し、できる限り小さくします。

<div class="landing-actions">

[使ってみる](/ja/guide/getting-started) [プレイグラウンドを開く](/ja/playground)

</div>
<div class="landing-note">

このテストにはバグがあります。`sort` はデフォルトで値を文字列として比較します。まずそのまま実行し、次に `sort { $a <=> $b } @$numbers` に書き換えて、もう一度実行してみてください。初回に Perl をダウンロードし、すべてブラウザ内で実行します。

</div>
</div>
<div class="vp-doc landing-evidence">

```perl run fails
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

property 'sorts' => [ fc->array(fc->nat(100)) ], sub ($numbers) {
    my @sorted = sort @$numbers;

    for my $i (1 .. $#sorted) {
        ok $sorted[ $i - 1 ] <= $sorted[$i];
    }

    ok 1;
}, seed => 48;

done_testing;
```

</div>
</section>
<section class="landing-section">
<div class="landing-text">

## 9 個の数から 2 個へ {#from-nine-numbers-to-two}

テストに具体的なリストは書いていません。`fc->array(fc->nat(100))` がリストを生成します。テストに失敗するリストが見つかると、同じように失敗する、より単純なリストを探し続けます。

最後に残ったのが**反例**です。文字列として並べ替えると 10 が 2 より前に来ます。この 2 個だけで原因がわかります。

[失敗レポートの読み方](/ja/guide/failures)

</div>
<div class="landing-evidence">

<ShrinkingSteps :steps="[[69,99,18,34,0,4,95,3,17],[0,4,95,3,17],[95,3,17],[3,17],[2,17],[2,13],[2,11],[2,10]]" />

</div>
</section>
<section class="landing-facts">
<div>

## fast-check と同じ結果 {#the-same-as-fast-check}

JavaScript の [fast-check](https://fast-check.dev/) を Perl に移植しました。言語の違いによる例外を除き、同じシードから同じ値が生成され、同じ反例が見つかります。

[ブラウザで比較する](/ja/compare/side-by-side)

</div>
<div>

## 対応する機能 {#all-of-it}

日付、メールアドレス、正規表現、再帰的なデータ、コマンド列、非同期処理の競合状態まで扱えます。移植の対象外は、非推奨の機能と JavaScript 固有の機能だけです。

[fast-check との違い](/ja/compare/differences)

</div>
<div>

## いつものテストに追加 {#in-your-usual-tests}

プロパティはテストファイル内のほかのアサーションと同じく、1 件のアサーションとして扱われます。Test::More でも使えます。

[最初のプロパティを書く](/ja/guide/getting-started)

</div>
</section>
</div>
