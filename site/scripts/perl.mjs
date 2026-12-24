// The same runtime as in the page, for the scripts running in Node.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { createRuntime } from '../.vitepress/theme/perl/runtime.js';

export const site = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function loadRuntime() {
  const assets = JSON.parse(fs.readFileSync(path.join(site, '.vitepress/theme/perl/assets.json'), 'utf8'));
  const read = ({ file }) => zlib.gunzipSync(fs.readFileSync(path.join(site, 'public/perl', file)));
  return createRuntime(await WebAssembly.compile(read(assets.interpreter)), JSON.parse(read(assets.modules)));
}
