# Arrays and hashes

## Arrays

```perl samples
fc->array(fc->nat(9))
```

```perl samples
fc->array(fc->boolean, min_length => 2, max_length => 4)
```

Without duplicates:

```perl samples
fc->unique_array(fc->nat(9))
```

What has to be unique can be a part of the items:

```perl samples
fc->unique_array(fc->record({ id => fc->nat(9), name => fc->string }), selector => sub ($user) { $user->{id} })
```

`fc->tuple` has a fixed length, with a different arbitrary for each position:

```perl samples
fc->tuple(fc->nat, fc->string, fc->boolean)
```

## Part of a list

```perl samples
fc->subarray([ 1 .. 5 ])
```

`fc->shuffled_subarray` also changes the order. With `min_length`, it shuffles the whole list:

```perl samples
fc->shuffled_subarray([ 1 .. 5 ], min_length => 5)
```

## Hashes

With known keys:

```perl samples
fc->record({ id => fc->uuid, name => fc->string, age => fc->nat(120) }, required_keys => [ 'id', 'name' ])
```

With any key:

```perl samples
fc->dictionary(fc->string_matching(qr/^[a-z]+$/), fc->nat, max_keys => 3)
```

## Anything

To check that a function does not die, whatever it receives:

```perl samples
fc->anything
```

Limited to what can be encoded in JSON:

```perl samples
fc->json_value(max_depth => 2)
```

## How large?

Nothing limits the length of an array by default, but only rather small ones are generated. `size` changes this: `xsmall`, `small`
(default), `medium`, `large`, `xlarge`, `max`, or something relative such as `+1`.

```perl samples
fc->array(fc->nat(9), size => 'medium')
```

A `max_length` does not make arrays larger: add `size => 'max'` to go up to it.
