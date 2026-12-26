# 設定 {#configuration}

## すべてのプロパティに適用する {#for-all-the-properties}

`fc->configure_global` はプロセス内の[パラメーター](/ja/guide/properties#parameters)のデフォルト値を変更します。テストから読み込むモジュールで呼び出してください。

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

fc->configure_global(num_runs => 10);

my $num_calls = 0;
property 'counts' => [ fc->nat ], sub ($n) { ok ++$num_calls };

is $num_calls, 10, 'runs';
done_testing;
```

夜間など、特定のときだけ実行回数を増やすには環境変数を設定します。テストを書き換える必要はありません。

```sh
FAST_CHECK_NUM_RUNS=10000 prove -l t
```

環境変数は `fc->configure_global` より優先されます。プロパティで直接指定した `num_runs` が最優先です。

## プラグイン {#plugins}

プラグインは個々のプロパティに渡すか、`fc->install_global_plugin` ですべてのプロパティに適用します。

| プラグイン | 動作 |
| --- | --- |
| `fc->before_each($code)`, `fc->after_each($code)` | 各回の実行前、実行後に呼び出す |
| `fc->timeout($milliseconds)` | 1 回の実行が制限時間を超えると失敗する |
| `fc->interrupt_after_time_limit($milliseconds)` | 制限時間を超えると実行や shrink を打ち切る |
| `fc->skip_equal_values`, `fc->ignore_equal_values` | 同じ値での実行を繰り返さない |
| `fc->unbiased` | 小さな値を優先して生成しない |

```perl run
use v5.36;
use Test2::V0;
use Test2::Tools::FastCheck;

my %cache;

property 'the cache starts empty' => [ fc->string ], sub ($key) {
    is scalar(keys %cache), 0;
    $cache{$key} = 1;
}, plugins => [ fc->before_each(sub { %cache = (); return }) ];

done_testing;
```

制限時間を超えたときに実行を中断できるのは、[非同期処理](/ja/guide/asynchronous)を待っている間だけです。それ以外の場合は、その回が終わってから所要時間を確認します。

## 生成した値を確認する {#have-a-look-at-the-values}

`fc->sample` は生成した値をいくつか返し、`fc->statistics` は生成した値を分類します。

```perl run
use v5.36;
use Test2::Tools::FastCheck;

say fc->stringify($_) for fc->sample(fc->email_address, 3);

fc->log_statistics(fc->statistics(
    fc->array(fc->nat),
    sub ($numbers) { @$numbers == 0 ? 'empty' : @$numbers < 5 ? 'less than 5' : '5 or more' },
    num_runs => 1000,
));
```
