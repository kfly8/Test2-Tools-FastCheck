# モデルベーステスト {#model-based-testing}

複数の操作を特定の順序で実行したときにだけ現れるバグがあります。操作を定義して、その組み合わせや順序を自動生成してみましょう。

各操作を、次のメソッドを持つ *コマンド* オブジェクトとして定義します。

- `check($model)` は現在の状態で実行できるかを返します。
- `run($model, $real)` はモデルと実装の両方で操作を実行し、結果が一致しなければ例外を投げます。
- `to_string` はレポート用の文字列を返します。省略できます。

*モデル* はテスト対象を単純化したものです。ここではリングバッファで実装したキューのモデルに、通常の配列を使います。

<PlaygroundExample file="queue.t" />

実行すると、バグを再現する短い操作列が反例として表示されます。`shift` がバッファの先頭に戻らないのが原因です。次のように修正できます。

```perl
$self->{start} = ($self->{start} + 1) % $self->{capacity};
```

## 再現する {#replay}

コマンド列には固有の経路があり、コマンド列の後に `replay_path` として表示されます。`seed` と `path` を指定したうえで、この値を `fc->commands` に渡します。

```perl
fc->commands([...], replay_path => '1:B');
```

fast-check のドキュメントの[モデルベーステスト](https://fast-check.dev/docs/guides/model-based-testing/)もご覧ください。
