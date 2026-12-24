// Writes the ranges of code points used by fast-check as a Perl module:
//   node grapheme-ranges.mjs ../../lib/Test2/Tools/FastCheck/GraphemeRanges.pm
import fs from 'node:fs';

const source = fs.readFileSync('node_modules/fast-check/lib/fast-check.js', 'utf8');
const { version } = JSON.parse(fs.readFileSync('node_modules/fast-check/package.json', 'utf8'));

// Ranges are packed into strings, and the library does not export them. Evaluating the code of the
// library itself is the way to be sure to read them as it does.
const [autonomous, decomposable] = [...source.matchAll(/unpackRanges\(("(?:[^"\\]|\\.)*")\)/g)].map((m) => eval(m[1]));
const [unpackSource] = /function unpackRanges[\s\S]*?\n}\n/.exec(source);
const unpackRanges = eval(`(${unpackSource})`);

function format(packed) {
  const hex = (n) => n.toString(16);
  const lines = [''];
  for (const [from, to] of unpackRanges(packed)) {
    const range = from === to ? hex(from) : `${hex(from)}-${hex(to)}`;
    const last = lines[lines.length - 1];
    if (`${last} ${range}`.length > 108) lines.push(range);
    else lines[lines.length - 1] = last ? `${last} ${range}` : range;
  }
  return `${lines.join('\n')}\n`;
}

fs.writeFileSync(
  process.argv[2],
  `package Test2::Tools::FastCheck::GraphemeRanges;

use v5.36;

# Generated from src/arbitrary/_internals/data/GraphemeRanges.ts of fast-check v${version}
#
# Ranges of code points, in hexadecimal:
# - autonomous: graphemes made of a single code point,
# - decomposable: autonomous graphemes made of several code points once in NFD.

use Exporter 'import';

our @EXPORT_OK = qw(autonomous_grapheme_ranges autonomous_decomposable_grapheme_ranges);

sub _parse ($source) {
    return [
        map {
            my ($from, $to) = split /-/;
            [ hex $from, hex($to // $from) ]
        } split(' ', $source)
    ];
}

sub autonomous_grapheme_ranges () { state $ranges = _parse(<<'RANGES') }
${format(autonomous)}RANGES

sub autonomous_decomposable_grapheme_ranges () { state $ranges = _parse(<<'RANGES') }
${format(decomposable)}RANGES

1;
`,
);
