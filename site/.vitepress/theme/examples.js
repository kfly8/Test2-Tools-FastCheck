// scripts/check.mjs executes the same files
import index from '../../examples/index.json';

const sources = import.meta.glob('../../examples/*/*', { query: '?raw', import: 'default', eager: true });
const read = (file) => sources[`../../examples/${file}`];

export const playground = index.playground.map((example) => ({ ...example, code: read(`playground/${example.file}`) }));

export const sideBySide = index.sideBySide.map((example) => ({
  ...example,
  javascript: read(`side-by-side/${example.name}.js`),
  perl: read(`side-by-side/${example.name}.pl`),
}));
