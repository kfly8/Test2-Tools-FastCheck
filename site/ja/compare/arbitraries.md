# すべての arbitrary を比較 {#all-the-arbitraries}

ブラウザ上で fast-check 5.0.1 と Perl 版を実行し、arbitrary ごとにそれぞれ 20 個の値を生成します。次に、3 回に 1 回の割合で失敗するプロパティの反例を探し、値を単純にしていく過程（shrink）を比較します。結果はその場で計算するので、好きなシードを試してみてください。

<ClientOnly><AllArbitraries /></ClientOnly>

値は両言語に共通の記法で表示します。`u` は `undef`、`null`、`undefined` を、`T` と `F` は真偽値を表します。浮動小数点数は `n3ff8000000000000` のようにバイト列で表します。

比較対象の定義は JavaScript 版が [cases.mjs](https://github.com/kfly8/Test2-Tools-FastCheck/blob/main/author/parity/cases.mjs)、Perl 版が [ParityCases.pm](https://github.com/kfly8/Test2-Tools-FastCheck/blob/main/t/lib/ParityCases.pm) にあります。モジュールのテストでも、あらかじめ記録した値を使って同じ比較をしています。
