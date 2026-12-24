import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';
import { runnableFences } from './runnable-fences.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = 'https://github.com/kfly8/Test2-Tools-FastCheck';

export default defineConfig({
  title: 'Test2::Tools::FastCheck',
  description: 'Property-based testing for Perl, ported from fast-check',
  base: '/Test2-Tools-FastCheck/',
  lang: 'en',
  cleanUrls: true,
  lastUpdated: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/Test2-Tools-FastCheck/icon.svg' }]],
  srcExclude: ['node_modules/**'],
  markdown: { config: runnableFences },
  vite: {
    // author/parity is out of this directory, but its files import fast-check
    resolve: { alias: { 'fast-check': path.join(here, '../node_modules/fast-check/lib/fast-check.js') } },
    server: { fs: { allow: [path.join(here, '../..')] } },
    worker: { format: 'es' },
    build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  },
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'Playground', link: '/playground' },
      { text: 'Compare with fast-check', link: '/compare/side-by-side', activeMatch: '/compare/' },
      { text: 'Reference', link: '/reference' },
    ],
    sidebar: [
      {
        text: 'Introduction',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Properties', link: '/guide/properties' },
          { text: 'Reading a failure', link: '/guide/failures' },
        ],
      },
      {
        text: 'Arbitraries',
        items: [
          { text: 'Primitives', link: '/guide/primitives' },
          { text: 'Strings and fake data', link: '/guide/strings' },
          { text: 'Arrays and hashes', link: '/guide/composites' },
          { text: 'Combining arbitraries', link: '/guide/combining' },
          { text: 'Functions and other values', link: '/guide/others' },
        ],
      },
      {
        text: 'Going further',
        items: [
          { text: 'Configuration', link: '/guide/configuration' },
          { text: 'Model-based testing', link: '/guide/model-based-testing' },
          { text: 'Asynchronous code', link: '/guide/asynchronous' },
        ],
      },
      {
        text: 'Is it really fast-check?',
        items: [
          { text: 'Side by side', link: '/compare/side-by-side' },
          { text: 'All the arbitraries', link: '/compare/arbitraries' },
          { text: 'Coming from fast-check', link: '/compare/differences' },
        ],
      },
      {
        items: [
          { text: 'Playground', link: '/playground' },
          { text: 'Reference', link: '/reference' },
          { text: 'Credits', link: '/credits' },
        ],
      },
    ],
    outline: [2, 3],
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: repository }],
    editLink: { pattern: `${repository}/edit/main/site/:path` },
    footer: {
      message: 'Ported from <a href="https://fast-check.dev/">fast-check</a> by Nicolas Dubien, under the MIT License.',
    },
  },
});
