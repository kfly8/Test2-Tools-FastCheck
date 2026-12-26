# クレジット {#credits}

- [fast-check](https://github.com/dubzzz/fast-check) は Nicolas Dubien 氏とコントリビューターによるもので、MIT ライセンスで提供されています。このモジュールは fast-check の移植版です。このサイトでは比較のためにオリジナルも実行しています。
- [zeroperl](https://github.com/6over3/zeroperl) は Perl を WebAssembly にコンパイルしたものです。[zeroperl-ts](https://github.com/6over3/zeroperl-ts) とともに Apache License 2.0 で提供されています。
- [Perl](https://www.perl.org/) と Test2 を含むコアモジュールには、Perl 本体と同じ Artistic License または GNU General Public License が適用されます。
- [VitePress](https://vitepress.dev/) と [CodeMirror](https://codemirror.net/) は MIT ライセンスで提供されています。

## ブラウザで動く Perl {#perl-in-a-browser}

ブラウザでは C で書かれた一部のモジュールを読み込めません。このサイトではサンプルに必要な機能を[代替モジュール](https://github.com/kfly8/Test2-Tools-FastCheck/tree/main/site/perl)で補っています。`POSIX` と `Storable` で使える関数は一部に限られます。また、プロセスやネットワーク、実行環境の外にあるファイルは利用できません。手元にインストールしたモジュールには、こうした制限はありません。
