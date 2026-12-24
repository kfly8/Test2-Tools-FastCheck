# Test2::Tools::FastCheck

Port of [fast-check](https://github.com/dubzzz/fast-check) to Perl. The goal is to stay
as close as possible to the original: same algorithms, same values given the same seed.
Read [PORTING.md](PORTING.md) before changing anything under `lib/`.

## Rules

- `t/parity.t` compares the port with outputs recorded from the JavaScript version. When it
  fails, the port is wrong, not the fixtures. Never edit `t/parity/*.json` by hand.
- Any difference with fast-check has to be deliberate, listed in `PORTING.md`, and in the
  documentation if users can notice it.
- A generated value depends on how many random numbers have been consumed before it. Do not
  reorder calls to `$mrng->next_int`, nor calls to `generate`.
- Do not iterate on hashes without sorting the keys: runs have to be reproducible.
- Code, comments and documentation are in English.

## Layout

[Camello](https://github.com/motemen/Camello) 0.2.5 decides of the indentation, the spaces and the
alignment. The CI runs this very version: format everything again when changing it. The line breaks
and the blank lines are up to the author, Camello keeps them.

Break the lines at 100 characters. Keep the callbacks on the line of the call (`foo(sub {`), and
do not break the line between a function called without parentheses and its arguments:
`property 'name' => [ ... ], sub ($x) {`, `push @list, {`. Lists laid out by hand go between
`#<<<` and `#>>>`. Separate by a blank line:

- the checks at the start of a function (`return ... unless ...`, `fail(...) if ...`) from the rest,
- the preparation of the variables from what makes use of them,
- any statement spanning over several lines from its neighbours,
- the final `return` of a function having more than a few lines.

Do not put blank lines in functions of a few lines, nor around each statement. When a condition
does not fit on the line of a pair (`key => $x ? ... : ...`), give it a name first.

## Commands

```sh
prove -l t/parity.t                              # comparison with fast-check, 10 seconds
PARITY_ONLY="array,ip v6" prove -l t/parity.t    # only some of its cases
prove -l t                                       # everything
camello format lib t && camello check lib t      # layout and lint, checked by the CI
cd author/parity && npm install && npm run generate    # records the fixtures again
```

## Pitfalls of Perl

- `0 .. 9` and `'0' .. '9'` both give numbers. Strings and numbers are not the same thing for
  `is_string`, `is_number` and `stringify`: use `map { "$_" } 0 .. 9`.
- A match with captures returns a list when given as an argument: `f($x && $s =~ /(.)/)`.
- `$1` is lost after another successful match, even inside of the replacement of `s///e`.
- `==` on references calls the overloaded operators of `Math::BigInt` and the like: compare
  the results of `refaddr`.
- `Time::Piece::gmtime` returns a list when not called in scalar context.
