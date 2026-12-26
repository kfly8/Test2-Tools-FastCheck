# 文字列とダミーデータ {#strings-and-fake-data}

## string {#string}

```perl samples
fc->string
```

```perl samples
fc->string(min_length => 3, max_length => 5)
```

文字列を構成する単位を `unit` で指定します。デフォルトは ASCII の表示可能文字を使う `grapheme-ascii` です。

```perl samples
fc->string(unit => 'grapheme')
```

| 単位 | 生成するもの |
| --- | --- |
| `grapheme-ascii` | ASCII の表示可能文字 |
| `grapheme` | 表示可能な書記素。複数の文字からなる場合もあります |
| `grapheme-composite` | 1 文字からなる表示可能な書記素 |
| `binary` | サロゲートを除く任意の文字 |
| `binary-ascii` | `"\x00"` から `"\x7f"` まで |
| 任意の arbitrary | その arbitrary が生成する値 |

```perl samples
fc->string(unit => fc->constant_from('a', 'b', '-'), min_length => 1)
```

生成されるのは文字列です。バイト列が必要ならエンコードしてください。

## string_matching {#string-matching}

正規表現にマッチする文字列を生成します。

```perl samples
fc->string_matching(qr/^[a-z]{2,5}-\d{3}$/)
```

`^` と `$` を忘れないでください。指定しないと、前後にほかの文字があってもマッチします。

```perl samples
fc->string_matching(qr/\d{3}/)
```

先読み、後読み、後方参照、`\b`、`i` フラグには対応していません。使うとエラーになります。

## 識別子 {#identifiers}

```perl samples
fc->uuid(version => [ 4, 7 ])
```

```perl samples
fc->ulid
```

## インターネット {#internet}

```perl samples
fc->email_address
```

```perl samples
fc->web_url(with_query_parameters => 1, with_fragments => 1)
```

```perl samples
fc->domain
```

```perl samples
fc->ip_v6
```

ほかにも `ip_v4`、`ip_v4_extended`、`web_authority`、`web_path`、`web_segment`、`web_query_parameters`、`web_fragments` があります。

## その他 {#others}

```perl samples
fc->lorem(max_count => 5)
```

```perl samples
fc->json
```

```perl samples
fc->base64_string
```

`fc->mixed_case` は別の arbitrary が生成した文字列の大文字と小文字を入れ替えます。

```perl samples
fc->mixed_case(fc->constant('content-type'))
```
