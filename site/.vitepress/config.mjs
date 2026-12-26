import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';
import { locales, prefix } from './locales.js';
import { markdownLabels, themeLabels } from './labels.mjs';
import { runnableFences } from './runnable-fences.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = 'https://github.com/kfly8/Test2-Tools-FastCheck';

function navigation(t, base) {
  return {
    nav: [
      { text: t.nav.guide, link: base + '/guide/getting-started', activeMatch: '/guide/' },
      { text: t.nav.playground, link: base + '/playground' },
      { text: t.nav.compare, link: base + '/compare/side-by-side', activeMatch: '/compare/' },
      { text: t.nav.reference, link: base + '/reference' },
    ],
    sidebar: [
      {
        text: t.nav.introduction,
        items: [
          { text: t.nav.gettingStarted, link: base + '/guide/getting-started' },
          { text: t.nav.properties, link: base + '/guide/properties' },
          { text: t.nav.failures, link: base + '/guide/failures' },
        ],
      },
      {
        text: t.nav.arbitraries,
        items: [
          { text: t.nav.primitives, link: base + '/guide/primitives' },
          { text: t.nav.strings, link: base + '/guide/strings' },
          { text: t.nav.composites, link: base + '/guide/composites' },
          { text: t.nav.combining, link: base + '/guide/combining' },
          { text: t.nav.others, link: base + '/guide/others' },
        ],
      },
      {
        text: t.nav.further,
        items: [
          { text: t.nav.configuration, link: base + '/guide/configuration' },
          { text: t.nav.modelBasedTesting, link: base + '/guide/model-based-testing' },
          { text: t.nav.asynchronous, link: base + '/guide/asynchronous' },
        ],
      },
      {
        text: t.nav.comparison,
        items: [
          { text: t.nav.sideBySide, link: base + '/compare/side-by-side' },
          { text: t.nav.allArbitraries, link: base + '/compare/arbitraries' },
          { text: t.nav.differences, link: base + '/compare/differences' },
        ],
      },
      {
        items: [
          { text: t.nav.playground, link: base + '/playground' },
          { text: t.nav.reference, link: base + '/reference' },
          { text: t.nav.credits, link: base + '/credits' },
        ],
      },
    ],
  };
}

// VitePress serializes this function for the browser, so keep it self-contained.
function tokenize(text) {
  // Apply MiniSearch's separators to identifiers in both documents and queries.
  const parts = text.split(/[\n\r\p{Z}\p{P}]+/u);
  const japanese = /([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+)/u;
  if (!japanese.test(text)) return parts;

  const segmenter = new Intl.Segmenter('ja', { granularity: 'word' });
  return parts.flatMap((part) => part.split(japanese)).flatMap((run) => {
    if (!run) return [];
    if (!japanese.test(run)) return [run];
    return Array.from(segmenter.segment(run))
      .filter(({ isWordLike }) => isWordLike)
      .map(({ segment }) => segment);
  });
}

const siteLocales = {};
const searchLocales = {};
for (const [locale, t] of Object.entries(locales)) {
  siteLocales[locale] = {
    label: t.label,
    lang: locale === 'root' ? 'en' : locale,
    description: t.description,
    themeConfig: {
      ...navigation(t, prefix(locale)),
      ...t.theme,
      outline: { level: [2, 3], label: t.outline },
      editLink: { pattern: `${repository}/edit/main/site/:path`, text: t.editLink },
    },
  };
  searchLocales[locale] = { translations: t.search };
}

export default defineConfig({
  title: 'Test2::Tools::FastCheck',
  description: locales.root.description,
  locales: siteLocales,
  cleanUrls: true,
  lastUpdated: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }]],
  srcExclude: ['node_modules/**'],
  markdown: {
    config(md) {
      runnableFences(md);
      markdownLabels(md);
    },
  },
  vite: {
    plugins: [themeLabels],
    // author/parity is out of this directory, but its files import fast-check
    resolve: { alias: { 'fast-check': path.join(here, '../node_modules/fast-check/lib/fast-check.js') } },
    server: { fs: { allow: [path.join(here, '../..')] } },
    worker: { format: 'es' },
    build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  },
  themeConfig: {
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: { tokenize } },
        locales: searchLocales,
      },
    },
    socialLinks: [{ icon: 'github', link: repository }],
  },
});
