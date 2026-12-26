# 基本の値 {#primitives}

*arbitrary* は値を生成し、その値を単純にする方法も持っています。このページのサンプルでは、生成した値をいくつか表示します。制約を変えて新しい値を生成してみてください。

制約はキーと値のペアかハッシュリファレンスで渡します。制約名のつづりを間違えるとエラーになります。

## 整数 {#integers}

```perl samples
fc->integer
```

デフォルトは符号付き 32 ビット整数です。バグが潜みやすい小さな値や境界付近の値をほかの値より頻繁に生成します。

```perl samples
fc->integer(min => -10, max => 10)
```

`fc->nat` は 0 以上の整数を生成します。上限も指定できます。

```perl samples
fc->nat(100)
```

`fc->max_safe_integer` と `fc->max_safe_nat` の上限は 2<sup>53</sup> − 1 です。さらに大きな値には、Math::BigInt のインスタンスを生成する `fc->big_int` を使います。

```perl samples
fc->big_int(min => 0, max => Math::BigInt->new(2)->bpow(100))
```

## 浮動小数点数 {#floating-point-numbers}

```perl samples
fc->double
```

特に指定しなければ、無限大と NaN も含みます。

```perl samples
fc->double(min => 0, max => 1, max_excluded => 1, no_nan => 1)
```

`fc->float` が生成するのは 32 ビットで表せる数だけです。どちらにも `min`、`max`、`min_excluded`、`max_excluded`、`no_default_infinity`、`no_nan`、`no_integer` を指定できます。

## 真偽値 {#booleans}

```perl samples
fc->boolean
```

`fc->falsy` は Perl で偽になるあらゆる値を生成します。

```perl samples
fc->falsy
```

## 日時 {#dates}

Time::Piece のインスタンスを生成します。上下限はエポックからの秒数か、`epoch` メソッドを持つオブジェクトで指定します。

```perl samples
fc->date(min => 0, max => 2_000_000_000)
```
