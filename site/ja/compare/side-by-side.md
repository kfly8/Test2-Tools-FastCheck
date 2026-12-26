---
layout: page
title: fast-check と並べて比較
---

<div class="vp-doc wide-page">

# 並べて比較 {#side-by-side}

JavaScript のオリジナルと Perl への移植版をブラウザ内で実行します。同じシードを指定すると、同じ回で失敗し、同じ経路で shrink して同じ反例にたどり着くはずです。シードやコードを変えて試してみてください。

<ClientOnly><SideBySide /></ClientOnly>

レポートにはそれぞれの言語のコードが含まれるため、表記が異なります。エラーの内容も異なります。この比較に限り、Perl 版も `__proto__` など fast-check が優先して生成する文字列を使います。通常は [Perl 向けの文字列](/ja/compare/differences#values)を使います。

生成できる値をひととおり調べるには、[すべての arbitrary を比較](/ja/compare/arbitraries)をご覧ください。

</div>
