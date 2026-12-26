import * as languages from './locales/index.js';

// VitePress uses "root" for the language served without a path prefix.
const { en, ...translations } = languages;
export const locales = { root: en, ...translations };
export const translatedLanguages = Object.keys(translations);
export const prefix = (locale) => locale === 'root' ? '' : '/' + locale;
