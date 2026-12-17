import { useCallback } from 'react';
import { useLocale, type Locale } from './locale';

// Translate exact built-in display strings only. Keep source values for actions and persistence.
export function useSampleText(english: ReadonlyMap<string, string>, override?: Locale) {
  const systemLocale = useLocale();
  const locale = override ?? systemLocale;
  return useCallback((text: string) => locale === 'en' ? english.get(text) ?? text : text,
    [english, locale]);
}
