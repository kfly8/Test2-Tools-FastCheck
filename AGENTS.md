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
caravan exec -- prove -l t/async                 # with each library, `caravan install --feature async` first
prove -lr t                                      # everything
camello format lib t site/perl author/upstream    # layout, checked by the CI
camello check lib t site/perl author/upstream     # lint, checked by the CI
cd author/parity && npm ci && npm run generate    # records the fixtures again
cd author/upstream && npm ci && npm run status    # what is left to port
```

## Continuous integration

What runs on GitHub Actions is locked. After any change, commit the lock too: `lockfile.yml` and the installation of
the modules fail otherwise.

- Actions: `.github/workflows/actions.lock`, written by [gh actions-lock](https://github.com/github/gh-actions-lock).
  Run it after having changed a `uses:`. Dependabot updates both, every month. It does not support the workflows of
  another repository: the ones of [cpan-workflows](https://github.com/kfly8/cpan-workflows) are pinned to a commit.
- npm: `package-lock.json`, installed by `npm ci --ignore-scripts`.
- CPAN, for what gets published: `site/` (Future) has a `cpanfile`, and a `cpanfile.snapshot` with the checksums next to
  it. [Caravan](https://github.com/miyagawa/caravan) installs nothing else with `--frozen`, and its own version is locked
  in `site.yml`. After having changed the `cpanfile`, run `caravan install` in `site/`, with Perl 5.42. Minilla is locked
  the same way by cpan-workflows.
- CPAN, for the tests: nothing is locked, on purpose. They have to fail when a new version of a dependency breaks the
  module, as it would for the users. These jobs can only read the repository, and publish nothing.
- Caches: none, as any job of `main` can write in the ones restored by another job, including the release. Only
  `mutation.yml` has one: it runs for pull requests, and `main` does not restore what they save.

`t/async` has its own jobs, with the feature `async` of the `cpanfile`. The other ones run without these modules.

## Release

GitHub Actions does everything, a local machine nothing. To release, merge the pull request of tagpr. The workflows are
shared with other modules, in [cpan-workflows](https://github.com/kfly8/cpan-workflows).

1. Each pull request describes what the users will notice under `{{$NEXT}}` in `Changes`.
2. `tagpr.yml` runs on each push to `main`, and keeps a pull request open: the new version, `Changes` and `META.json`,
   written by `minil prepare`. Its CI starts once somebody approves it, on its page.
3. The next version is v0.0.2 after v0.0.1. For another one, give the label `tagpr:minor` or `tagpr:major` to this pull
   request, then `gh workflow run tagpr` to write it again.
4. Merging it creates the tag, and starts `release.yml`: tests of the tag, archive and attestation of where it comes
   from, upload to PAUSE, then a release on GitHub. This cannot be undone: PAUSE does not accept the same version twice,
   and the releases are immutable.

When a job fails, run it again from its page. The upload uses `PAUSE_TOKEN`, a secret of the environment `pause`, which
only accepts the tags `v*`. Create it on [PAUSE](https://pause.perl.org/pause/authenquery?ACTION=new_token).

Anybody can check an archive, whether it comes from CPAN or GitHub:

```sh
gh attestation verify Test2-Tools-FastCheck-v0.0.2.tar.gz --repo kfly8/Test2-Tools-FastCheck \
    --signer-workflow kfly8/cpan-workflows/.github/workflows/build.yml
```

v0.0.1 has been built by `kfly8/Test2-Tools-FastCheck/.github/workflows/release-build.yml` instead.

## Site

`site/` is the documentation, published by `.github/workflows/site.yml` on <https://fastcheck.kobaken.co/>: GitHub Pages
serves it, the domain is in the settings of the repository, and Cloudflare has a `CNAME` to `kfly8.github.io` without
its proxy, as GitHub could not renew the certificate through it.

UI strings live in `site/.vitepress/locales/<lang>.js`. To add a language, copy and translate
`en.js`, add one export to `locales/index.js`, and add the translated pages under `site/<lang>/`.
Run `npm run assets` to generate each `reference.md`. Translations are an exception to the English rule.
When changing an English page, update its translations too. `npm run check` compares dictionary keys
and value types, and checks that code blocks match, but cannot check the prose.

Perl runs there thanks to zeroperl, a build of Perl 5.42 for WebAssembly: `npm run assets` gathers the modules it needs,
and has to be executed again when `lib/` or `site/perl/` change.

```sh
cd site && npm ci
caravan exec -- npm run assets     # requires Perl 5.42, and `caravan install` first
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
