import { resolveAppStrings } from '@/os/useAppStrings';
import { useLocale } from '@/os/locale';
import { englishCatalogText } from '../catalogLocale';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';
export function useTaobaoStrings() {
  const locale = useLocale();
  const stringsForLocale = resolveAppStrings(strings, stringsEn, locale);
  return { ...stringsForLocale, catalog: locale === 'en' ? englishCatalogText : (value: string) => value };
}
