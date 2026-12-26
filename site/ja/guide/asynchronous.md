# 非同期処理 {#asynchronous-code}

`property` はイベントループの種類を問わず、関数が返した非同期処理の完了を待ちます。[Future::AsyncAwait](https://metacpan.org/pod/Future::AsyncAwait) を使った例です。

```perl
use Future::AsyncAwait;

property 'keeps what has been stored' => [ fc->string, fc->string ], async sub ($key, $value) {
    await $store->set($key, $value);
    my $stored = await $store->get($key);
    is $stored, $value;
};
```

次のものに対応しています。

- `Future` とそのサブクラス（`IO::Async::Future`、`Future::Mojo`、`AnyEvent::Future`、`Future::IO` が使うクラスなど）
- `Mojo::Promise`、`Promise::XS`、イベントループをバックエンドに使う `Promises`
- `AnyEvent` の条件変数と、それを待つ `Coro` のスレッド
- `Future::AsyncAwait::Awaitable` に準拠するその他のクラス
- [`fc->register_awaitable`](/ja/reference#fc-register-awaitable-class-then-code-defer-code-wait-code) で登録したクラス

このモジュールのインストールに、これらのライブラリは必要ありません。

## 競合状態 {#race-conditions}

多くの場合、処理は開始した順に完了します。`fc->scheduler` を使うと、ほかの完了順序も試せます。非同期処理の結果をいったん保留し、生成した順序で 1 つずつ解放します。

この検索ボックスは入力が変わるたびに検索します。最初の検索が 2 回目の検索より後に終わると、どうなるでしょうか。

<PlaygroundExample file="search.t" />

反例には失敗を引き起こす完了順序と、それに続いて検索語のリストが表示されます。fast-check と同様、順序そのものは shrink の対象外です。検索語のリストが完了順序のリストより長ければ、もう一度実行してみてください。

```text
Counterexample: [fc->scheduler_for('
-> [task2] function::search("raku") resolved with value "about raku"
-> [task1] function::search("perl") resolved with value "about perl"'),["perl","raku"]]
```

古い検索の結果を無視するように修正します。

```perl
sub type ($self, $query) {
    my $id = ++$self->{last_id};

    return $self->{search}->($query)->on_done(sub ($results) {
        $self->{results} = $results if $id == $self->{last_id};
    });
}
```

::: info 補足
ブラウザ内の Perl では C で書かれた `Future::AsyncAwait` を使えないため、この例ではコールバックを使っています。`Future::AsyncAwait` が使える環境なら、クラスを次のように書けます。

```perl
async sub type ($self, $query) {
    $self->{results} = await $self->{search}->($query);
    return;
}
```
:::

## スケジューラ {#scheduler}

| メソッド | 動作 |
| --- | --- |
| `schedule($awaitable, $label)` | 開始済みの処理の結果を保留する |
| `schedule_function($name, $code)` | 結果を保留する関数を返す |
| `schedule_sequence([ $code, ... ])` | 処理を順番に実行する |
| `wait_idle` | 途中で追加された処理も含め、すべて解放する |
| `wait_next($count)` | `$count` 件の処理を解放する |
| `wait_for($awaitable)` | 指定した処理の結果が確定するまで処理を解放する |
| `count`, `report` | それぞれ保留中の件数と全処理の一覧を返す |

- 保留したままの処理を待っても、待機は終わりません。`fc->timeout` で時間切れを失敗として検出できます。
- `@typed` のように、各回の実行が終わるまで `async sub` の戻り値を保持してください。参照がなくなると `Future::AsyncAwait` が処理を停止します。

## バグを再現するテストを残す {#keep-the-bug-as-a-test}

`fc->scheduler_for` は指定した順序で処理を解放します。反例からコピーするか、処理の番号を指定してください。

```perl
my $scheduler = fc->scheduler_for([ 2, 1 ]);
```

## コマンド {#commands}

[モデルベーステスト](/ja/guide/model-based-testing)には、`check` や `run` が非同期のコマンド向けに 2 つの関数があります。

- `fc->async_model_run($setup, $commands)` は各コマンドの完了を待ってから次のコマンドを実行します。
- `fc->scheduled_model_run($scheduler, $setup, $commands)` はさらに、コマンドの合間にスケジューラが保留している処理を解放します。

## 制限時間 {#time-limits}

`fc->timeout` と `fc->interrupt_after_time_limit` は、処理の完了を待っている実行を中断します。[設定](/ja/guide/configuration#plugins)をご覧ください。

競合状態については fast-check の[競合状態のガイド](https://fast-check.dev/docs/guides/race-conditions/)で詳しく説明しています。
