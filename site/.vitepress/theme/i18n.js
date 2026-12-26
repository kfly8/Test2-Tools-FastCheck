import { useData } from 'vitepress';

export function useTranslation() {
  const { localeIndex } = useData();
  return (english, japanese) => localeIndex.value === 'ja' ? japanese : english;
}
