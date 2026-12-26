// VitePress 1.6 has no theme options for these screen reader labels.
// Translate them in the Vue templates so SSR and client navigation agree.
const labels = {
  VPNavBarMenu: ['Main Navigation', 'メインメニュー'],
  VPSidebar: ['Sidebar Navigation', 'サイドバー'],
  VPDocFooter: ['Pager', 'ページ移動'],
  VPNavBarHamburger: ['mobile navigation', 'モバイルメニュー', 'aria-label'],
  VPNavBarExtra: ['extra navigation', 'その他のメニュー', 'label'],
  VPSidebarItem: ['toggle section', 'セクションを開閉', 'aria-label'],
};

export const themeLabels = {
  name: 'vitepress-navigation-labels',
  enforce: 'pre',
  transform(source, id) {
    const name = /\/vitepress\/dist\/client\/theme-default\/components\/(\w+)\.vue$/.exec(id)?.[1];
    if (!labels[name]) return;
    const [en, ja, attr] = labels[name];
    const text = `pageLang === 'ja' ? '${ja}' : '${en}'`;
    return source
      .replace(/<script\b[^>]*\bsetup\b[^>]*>/, `$&
import { useData as usePageData } from 'vitepress'
const { lang: pageLang } = usePageData()`)
      .replace(attr ? `${attr}="${en}"` : en, attr ? `:${attr}="${text}"` : `{{ ${text} }}`);
  },
};

export function markdownLabels(md) {
  md.core.ruler.push('japanese-permalinks', ({ env, tokens }) => {
    if (!env.relativePath?.startsWith('ja/')) return;
    for (const token of tokens) {
      for (const child of token.children ?? []) {
        if (child.attrGet('class') !== 'header-anchor') continue;
        const title = token.children
          .filter(({ type }) => type === 'text' || type === 'code_inline')
          .map(({ content }) => content)
          .join('')
          .trim();
        child.attrSet('aria-label', `「${title}」へのリンク`);
      }
    }
  });

  const { fence } = md.renderer.rules;
  md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
    const html = fence(tokens, index, options, env, renderer);
    return env.relativePath?.startsWith('ja/')
      ? html.replace('title="Copy Code"', 'title="コードをコピー"')
      : html;
  };
}
