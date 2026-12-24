# Strings and fake data

## string

```perl samples
fc->string
```

```perl samples
fc->string(min_length => 3, max_length => 5)
```

`unit` tells what strings are made of. The default is `grapheme-ascii`: the printable characters of ASCII.

```perl samples
fc->string(unit => 'grapheme')
```

| Unit | |
| --- | --- |
| `grapheme-ascii` | Printable characters of ASCII |
| `grapheme` | Anything printable, sometimes made of several characters |
| `grapheme-composite` | Anything printable made of one character |
| `binary` | Any character, except surrogates |
| `binary-ascii` | From `"\x00"` to `"\x7f"` |
| an arbitrary | Whatever it generates |

```perl samples
fc->string(unit => fc->constant_from('a', 'b', '-'), min_length => 1)
```

These are strings of characters. Encode them if you need bytes.

## string_matching

Strings matching a regex:

```perl samples
fc->string_matching(qr/^[a-z]{2,5}-\d{3}$/)
```

Do not forget `^` and `$`. Without them, the regex also matches with something before or after:

```perl samples
fc->string_matching(qr/\d{3}/)
```

Not supported, and reported as errors: lookaheads, lookbehinds, backreferences, `\b`, and the flag `i`.

## Identifiers

```perl samples
fc->uuid(version => [ 4, 7 ])
```

```perl samples
fc->ulid
```

## Internet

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

See also `ip_v4`, `ip_v4_extended`, `web_authority`, `web_path`, `web_segment`, `web_query_parameters` and `web_fragments`.

## Others

```perl samples
fc->lorem(max_count => 5)
```

```perl samples
fc->json
```

```perl samples
fc->base64_string
```

`fc->mixed_case` changes the case of the strings of another arbitrary:

```perl samples
fc->mixed_case(fc->constant('content-type'))
```
