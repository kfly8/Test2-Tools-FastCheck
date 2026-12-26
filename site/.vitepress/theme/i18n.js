import { useData } from 'vitepress';
import { computed } from 'vue';
import { locales } from '../locales.js';

export function useTranslation() {
  const { localeIndex } = useData();
  return computed(() => locales[localeIndex.value]);
}
