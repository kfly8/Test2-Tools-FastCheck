import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';
import { markdownLabels, themeLabels } from './labels.mjs';
import { runnableFences } from './runnable-fences.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = 'https://github.com/kfly8/Test2-Tools-FastCheck';

function navigation(ja) {
  const t = (en, translation) => ja ? translation : en;
  const base = ja ? '/ja' : '';
  return {
    nav: [
      { text: t('Guide', 'ガイド'), link: base + '/guide/getting-started', activeMatch: '/guide/' },
      { text: t('Playground', 'プレイグラウンド'), link: base + '/playground' },
      { text: t('Compare with fast-check', 'fast-check と比較'), link: base + '/compare/side-by-side', activeMatch: '/compare/' },
      { text: t('Reference', 'リファレンス'), link: base + '/reference' },
    ],
    sidebar: [
      {
        text: t('Introduction', '入門'),
        items: [
          { text: t('Getting started', 'はじめに'), link: base + '/guide/getting-started' },
          { text: t('Properties', 'プロパティ'), link: base + '/guide/properties' },
          { text: t('Reading a failure', '失敗レポートの読み方'), link: base + '/guide/failures' },
        ],
      },
      {
        text: t('Arbitraries', 'arbitrary'),
        items: [
          { text: t('Primitives', '基本の値'), link: base + '/guide/primitives' },
          { text: t('Strings and fake data', '文字列とダミーデータ'), link: base + '/guide/strings' },
          { text: t('Arrays and hashes', '配列とハッシュ'), link: base + '/guide/composites' },
          { text: t('Combining arbitraries', 'arbitrary を組み合わせる'), link: base + '/guide/combining' },
          { text: t('Functions and other values', '関数とその他の値'), link: base + '/guide/others' },
        ],
      },
      {
        text: t('Going further', '応用'),
        items: [
          { text: t('Configuration', '設定'), link: base + '/guide/configuration' },
          { text: t('Model-based testing', 'モデルベーステスト'), link: base + '/guide/model-based-testing' },
          { text: t('Asynchronous code', '非同期処理'), link: base + '/guide/asynchronous' },
        ],
      },
      {
        text: t('Is it really fast-check?', 'fast-check との比較'),
        items: [
          { text: t('Side by side', '並べて比較'), link: base + '/compare/side-by-side' },
          { text: t('All the arbitraries', 'すべての arbitrary を比較'), link: base + '/compare/arbitraries' },
          { text: t('Coming from fast-check', 'fast-check との違い'), link: base + '/compare/differences' },
        ],
      },
      {
        items: [
          { text: t('Playground', 'プレイグラウンド'), link: base + '/playground' },
          { text: t('Reference', 'リファレンス'), link: base + '/reference' },
          { text: t('Credits', 'クレジット'), link: base + '/credits' },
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

const searchJa = {
  button: { buttonText: '検索', buttonAriaLabel: 'サイト内を検索' },
  modal: {
    displayDetails: '詳細を表示',
    resetButtonTitle: '検索をリセット',
    backButtonTitle: '検索を閉じる',
    noResultsText: '該当する結果がありません',
    footer: {
      selectText: '選択', selectKeyAriaLabel: 'Enter キー',
      navigateText: '移動', navigateUpKeyAriaLabel: '上矢印キー', navigateDownKeyAriaLabel: '下矢印キー',
      closeText: '閉じる', closeKeyAriaLabel: 'Esc キー',
    },
  },
};

export default defineConfig({
  title: 'Test2::Tools::FastCheck',
  description: 'Property-based testing for Perl, ported from fast-check',
  locales: {
    root: { label: 'English', lang: 'en', themeConfig: navigation(false) },
    ja: {
      label: '日本語',
      lang: 'ja',
      description: 'JavaScript の fast-check を Perl に移植したプロパティベーステスト用ライブラリ',
      themeConfig: {
        ...navigation(true),
        notFound: {
          title: 'ページが見つかりません',
          quote: 'ページが移動または削除された可能性があります。',
          linkText: 'ホームに戻る',
          linkLabel: '日本語版のホームに戻る',
        },
        outline: { level: [2, 3], label: 'このページの目次' },
        docFooter: { prev: '前のページ', next: '次のページ' },
        editLink: { pattern: `${repository}/edit/main/site/:path`, text: 'GitHub でこのページを編集' },
        lastUpdated: { text: '最終更新日' },
        langMenuLabel: '言語を選択',
        sidebarMenuLabel: 'メニュー',
        returnToTopLabel: 'ページ上部へ戻る',
        skipToContentLabel: '本文へ移動',
        darkModeSwitchLabel: '外観',
        lightModeSwitchTitle: 'ライトモードに切り替える',
        darkModeSwitchTitle: 'ダークモードに切り替える',
        footer: {
          message: 'Nicolas Dubien 氏による <a href="https://fast-check.dev/">fast-check</a>（MIT ライセンス）の Perl 移植版です。',
        },
      },
    },
  },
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
    outline: [2, 3],
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: { tokenize } },
        locales: { ja: { translations: searchJa } },
      },
    },
    socialLinks: [{ icon: 'github', link: repository }],
    editLink: { pattern: `${repository}/edit/main/site/:path` },
    footer: {
      message: 'Ported from <a href="https://fast-check.dev/">fast-check</a> by Nicolas Dubien, under the MIT License.',
    },
  },
});
