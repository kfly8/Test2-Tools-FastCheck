import { locales } from './locales.js';

// VitePress 1.6 has no theme options for these screen reader labels.
// Translate them in the Vue templates so SSR and client navigation agree.
const attributes = {
  VPNavBarHamburger: 'aria-label',
  VPNavBarExtra: 'label',
  VPSidebarItem: 'aria-label',
};

export const themeLabels = {
  name: 'vitepress-navigation-labels',
  enforce: 'pre',
  transform(source, id) {
    const name = /\/vitepress\/dist\/client\/theme-default\/components\/(\w+)\.vue$/.exec(id)?.[1];
    const en = locales.root.theme.navigationLabels[name];
    if (!en) return;
    const attr = attributes[name];
    const text = `pageTheme.navigationLabels.${name}`;
    return source
      .replace(/<script\b[^>]*\bsetup\b[^>]*>/, `$&
import { useData as usePageData } from 'vitepress'
const { theme: pageTheme } = usePageData()`)
      .replace(attr ? `${attr}="${en}"` : en, attr ? `:${attr}="${text}"` : `{{ ${text} }}`);
  },
};

function dictionary(env) {
  const directory = env.relativePath?.split('/')[0];
  return locales[directory] ?? locales.root;
}

export function markdownLabels(md) {
  md.core.ruler.push('localized-permalinks', ({ env, tokens }) => {
    const t = dictionary(env);
    for (const token of tokens) {
      for (const child of token.children ?? []) {
        if (child.attrGet('class') !== 'header-anchor') continue;
        const title = t === locales.root ? token.content : token.children
          .filter(({ type }) => type === 'text' || type === 'code_inline')
          .map(({ content }) => content)
          .join('')
          .trim();
        child.attrSet('aria-label', t.permalink(title));
      }
    }
  });

  const { fence } = md.renderer.rules;
  md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
    const html = fence(tokens, index, options, env, renderer);
    return html.replace(`title="${locales.root.copyCode}"`, `title="${dictionary(env).copyCode}"`);
  };
}
