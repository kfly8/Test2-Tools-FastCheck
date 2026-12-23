// One-to-one with t/lib/ParityCanon.pm: the same value leads to the same string in both languages
import * as fc from 'fast-check';

const buffer = new DataView(new ArrayBuffer(8));

function escape(text) {
  return text.replace(/[^\x20-\x7e]|["\\]/gu, (c) => `\\{${c.codePointAt(0).toString(16)}}`);
}

function byCodePoint(a, b) {
  const [ca, cb] = [[...a], [...b]];
  for (let i = 0; i < Math.min(ca.length, cb.length); ++i) {
    if (ca[i] !== cb[i]) return ca[i].codePointAt(0) - cb[i].codePointAt(0);
  }
  return ca.length - cb.length;
}

export function canon(value, parents = []) {
  if (value === undefined || value === null) return 'u';
  if (typeof value === 'boolean') return value ? 'T' : 'F';
  if (typeof value === 'bigint') return `i${value}`;
  if (typeof value === 'string') return `"${escape(value)}"`;
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return 'nNaN';
    if (Number.isSafeInteger(value) && !Object.is(value, -0)) return String(value);
    buffer.setFloat64(0, value);
    return `n${buffer.getBigUint64(0).toString(16).padStart(16, '0')}`;
  }
  if (parents.includes(value)) return `^${parents.length - parents.indexOf(value)}`;
  const nested = [...parents, value];
  if (Array.isArray(value)) {
    const items = [];
    for (let i = 0; i < value.length; ++i) items.push(i in value ? canon(value[i], nested) : '_');
    return `[${items.join(',')}]`;
  }
  const keys = Object.keys(value).sort(byCodePoint);
  return `{${keys.map((k) => `"${escape(k)}":${canon(value[k], nested)}`).join(',')}}`;
}

// Fixtures must stay small
export function shorten(text) {
  return text.length <= 60 ? text : `${text.substring(0, 24)}~${text.length}~${fc.hash(text)}`;
}
