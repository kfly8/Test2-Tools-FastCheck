# 配列とハッシュ {#arrays-and-hashes}

## 配列 {#arrays}

```perl samples
fc->array(fc->nat(9))
```

```perl samples
fc->array(fc->boolean, min_length => 2, max_length => 4)
```

重複を除くには、次のようにします。

```perl samples
fc->unique_array(fc->nat(9))
```

要素の一部だけを使って重複を判定することもできます。

```perl samples
fc->unique_array(fc->record({ id => fc->nat(9), name => fc->string }), selector => sub ($user) { $user->{id} })
```

`fc->tuple` は長さが固定で、位置ごとに異なる arbitrary を指定できます。

```perl samples
fc->tuple(fc->nat, fc->string, fc->boolean)
```

## リストの一部を取り出す {#part-of-a-list}

```perl samples
fc->subarray([ 1 .. 5 ])
```

`fc->shuffled_subarray` は順序も入れ替えます。`min_length` にリストの長さを指定すると、リスト全体をシャッフルできます。

```perl samples
fc->shuffled_subarray([ 1 .. 5 ], min_length => 5)
```

## ハッシュ {#hashes}

キーが決まっている場合は、次のようにします。

```perl samples
fc->record({ id => fc->uuid, name => fc->string, age => fc->nat(120) }, required_keys => [ 'id', 'name' ])
```

キーも生成する場合は、次のようにします。

```perl samples
fc->dictionary(fc->string_matching(qr/^[a-z]+$/), fc->nat, max_keys => 3)
```

## 任意の値 {#anything}

どんな値を渡しても関数が例外を投げないことを確認するには、次のようにします。

```perl samples
fc->anything
```

JSON にエンコードできる値に限定することもできます。

```perl samples
fc->json_value(max_depth => 2)
```

## 配列の大きさ {#how-large}

デフォルトでは配列の長さに上限はありませんが、生成されるのは比較的小さな配列です。大きさを変えるには `size` に `xsmall`、`small`（デフォルト）、`medium`、`large`、`xlarge`、`max` のいずれか、または `+1` などの相対値を指定します。

```perl samples
fc->array(fc->nat(9), size => 'medium')
```

`max_length` を指定するだけでは配列は大きくなりません。上限まで生成したい場合は `size => 'max'` も指定します。
