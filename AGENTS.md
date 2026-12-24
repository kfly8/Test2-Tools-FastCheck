# Test2::Tools::FastCheck

Port of [fast-check](https://github.com/dubzzz/fast-check) to Perl. The goal is to stay
as close as possible to the original: same algorithms, same values given the same seed.
Read [PORTING.md](PORTING.md) before changing anything under `lib/`.

## Rules

- `t/parity.t` compares the port with outputs recorded from the JavaScript version. When it
  fails, the port is wrong, not the fixtures. `t/async` does the same for the scheduler. Never edit `t/parity/*.json` by hand.
- Any difference with fast-check has to be deliberate, listed in `PORTING.md`, and in the
  documentation if users can notice it.
- The header of each module lists the sources it comes from (`src/arbitrary/{uuid,ulid}.ts`). Keep it exact:
  `author/upstream` relies on it to tell which modules a new version of fast-check affects.
- A generated value depends on how many random numbers have been consumed before it. Do not
  reorder calls to `$mrng->next_int`, nor calls to `generate`.
- Do not iterate on hashes without sorting the keys: runs have to be reproducible.
- Only `Awaitable.pm` knows the classes of futures and promises, and their event loops. None of them can become a
  dependency, except for the feature `async` of the `cpanfile`. See "Asynchronous code" in `PORTING.md`.
- Code, comments and documentation are in English.
- In the examples, name the values after what they are: `$numbers` or `$words`, not `$xs`.

## Layout of the Perl code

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
prove -l t/async                                 # with each library, `cpm install -g --feature async` first
prove -lr t                                      # everything
camello format lib t site/perl author/upstream author/lock.pl    # layout, checked by the CI
camello check lib t site/perl author/upstream author/lock.pl     # lint, checked by the CI
cd author/parity && npm ci && npm run generate    # records the fixtures again
cd author/upstream && npm ci && npm run status    # what is left to port
```

## Continuous integration

What runs on GitHub Actions is locked. After any change, commit the lock too: `lockfile.yml` and the installation of
the modules fail otherwise.

- Actions: `.github/workflows/actions.lock`, written by [gh actions-lock](https://github.com/github/gh-actions-lock).
  Run it after having changed a `uses:`. Dependabot updates both, every month.
- npm: `package-lock.json`, installed by `npm ci --ignore-scripts`.
- CPAN, for what gets published: `author/release/` (Minilla) and `site/` (Future) have a `cpanfile`, and an index of
  CPAN reduced to what it needs, `02packages.details.txt`. `cpm` cannot install anything else. After having changed the
  `cpanfile`, run `perl author/lock.pl author/release` or `perl author/lock.pl site`, with Perl 5.42 and Carton.
- CPAN, for the tests: nothing is locked, on purpose. They have to fail when a new version of a dependency breaks the
  module, as it would for the users. These jobs can only read the repository, and publish nothing.
- Caches: none, as any job of `main` can write in the ones restored by another job, including the release.

`t/async` has its own jobs, with the feature `async` of the `cpanfile`. The other ones run without these modules.

## Release

The archive is built by GitHub Actions, never on a local machine. `gh attestation` checks that it comes from the tag.
Start the workflow once the CI has succeeded for the commit of the tag: it does not run the tests again.

```sh
minil release                        # new version, Changes and tag. Does not upload anything.
gh workflow run release --ref 0.01   # the tag: builds, attests, then publishes a release on GitHub
gh release download 0.01
gh attestation verify Test2-Tools-FastCheck-0.01.tar.gz --repo kfly8/Test2-Tools-FastCheck \
    --signer-workflow kfly8/Test2-Tools-FastCheck/.github/workflows/release-build.yml \
    --source-ref refs/tags/0.01
cpan-upload Test2-Tools-FastCheck-0.01.tar.gz
```

## Site

`site/` is the documentation, published by `.github/workflows/site.yml` on
<https://kfly8.github.io/Test2-Tools-FastCheck/>. Perl runs there thanks to zeroperl, a build of Perl 5.42 for
WebAssembly: `npm run assets` gathers the modules it needs, and has to be executed again when `lib/` or `site/perl/` change.

```sh
cd site && npm ci
npm run assets     # requires Future and Perl 5.42, use PERL=/path/to/perl if this is not the default one
npm run check      # executes all the examples, and compares with fast-check using a random seed
npm run dev
```

- Blocks of code starting by ```` ```perl run ````, ```` ```perl run fails ```` and ```` ```perl samples ```` can be executed by the
  readers. `npm run check` makes sure that they pass, fail, or generate values.
- `examples/side-by-side/`: each line of the JavaScript has its counterpart on the same line of the Perl, or an empty
  one. Up to 67 characters fit in half of a laptop's screen.
- `reference.md` comes from the documentation of the module. Do not explain property-based testing: refer to the
  documentation of fast-check.
- zeroperl cannot load modules written in C. `site/perl/` has the replacements.

## Pitfalls of Perl

- `0 .. 9` and `'0' .. '9'` both give numbers. Strings and numbers are not the same thing for
  `is_string`, `is_number` and `stringify`: use `map { "$_" } 0 .. 9`.
- A match with captures returns a list when given as an argument: `f($x && $s =~ /(.)/)`.
- `$1` is lost after another successful match, even inside of the replacement of `s///e`.
- `==` on references calls the overloaded operators of `Math::BigInt` and the like: compare
  the results of `refaddr`.
- `Time::Piece::gmtime` returns a list when not called in scalar context.
