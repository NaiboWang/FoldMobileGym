import { useSampleText } from '@/os/useSampleText';
import { samplesEn } from '../res/samples.en';
import { useLocale } from '../locale';

export function useRedBookSampleText() {
  return useSampleText(samplesEn, useLocale());
}
