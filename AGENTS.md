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

`perltidy` decides of everything but the paragraphs: it keeps the blank lines, and only adds the
ones before `if`, `for`, `while`... Separate by a blank line:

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
perltidy -b $(git ls-files '*.pm' '*.t')         # layout, checked by the CI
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
