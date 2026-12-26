# fast-check との違い {#coming-from-fast-check}

## 命名規則 {#names}

メソッド名と制約名にはスネークケースを使います。制約はオブジェクトではなく、キーと値のペアで渡します。

| fast-check | Perl |
| --- | --- |
| `fc.uniqueArray(arb, { minLength: 1 })` | `fc->unique_array($arb, min_length => 1)` |
| `fc.constantFrom('a', 'b')` | `fc->constant_from('a', 'b')` |
| `arb.map((x) => x + 1)` | `$arb->map(sub ($x) { $x + 1 })` |
| `fc.ipV4()`, `fc.bigInt()` | `fc->ip_v4`, `fc->big_int` |
| `await fc.assert(fc.property(arb, fn), { seed })` | `fc->assert(fc->property($arb, $fn), seed => $seed)` |
| `fc.scheduler()`, `s.scheduleFunction(fn)` | `fc->scheduler`, `$s->schedule_function($name, $fn)` |
| `await s.waitIdle()` | `await $s->wait_idle` |
| `test.prop([arb])('name', fn)` | `property 'name' => [$arb], $fn` |

最後の行は [`@fast-check/vitest`](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/) の例です。Test2 では `property` が同じ役割を果たします。

## 未対応の機能 {#not-available}

JavaScript 固有の型付き配列、`Set`、`Map`、ボックス化された値、プロトタイプが null のオブジェクト、React 用のスケジューラの制約 `act` は使えません。非推奨の `waitOne` と `waitAll` にも対応していません。

## 値 {#values}

- `null` と `undefined` はどちらも `undef` で表します。
- ハッシュのキーに順序はありません。同じシードで fast-check と同じ値を得るには、`fc->record([ b => ..., a => ... ])` のようにモデルを配列リファレンスで渡します。
- `falsy` は `'0'` を含め、Perl で偽になる値を生成します。
- `date` は秒単位の精度で Time::Piece のインスタンスを生成します。
- JavaScript 版ではときどき `__proto__` などの文字列が生成されます。Perl 版では `0 but true`、`1e1000`、`ARRAY(0x0)`、`DESTROY` など、Perl で問題を起こしやすい文字列を生成します。
- `string_matching` は Perl の正規表現の構文を解釈します。

## 実行 {#execution}

- `fc->property` に渡した関数が例外を投げるか、*定義済みの*偽の値を返すと失敗します。`property` では戻り値を無視します。
- 関数は[非同期](/ja/guide/asynchronous)でもかまいません。`fc->assert` が完了まで待ちます。
- `timeout` と `interrupt_after_time_limit` で実行を中断できるのは、非同期処理を待っている間だけです。
- デフォルトでレポートにはエラーと Perl コードが含まれます。

違いの一覧は [PORTING.md](https://github.com/kfly8/Test2-Tools-FastCheck/blob/main/PORTING.md) にあります。
