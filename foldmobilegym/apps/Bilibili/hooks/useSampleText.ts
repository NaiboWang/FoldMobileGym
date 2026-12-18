import { useSampleText } from '@/os/useSampleText';
import { samplesEn } from '../res/samples.en';
import { useLocale } from '../locale';

export function useBilibiliSampleText() {
  return useSampleText(samplesEn, useLocale());
}
