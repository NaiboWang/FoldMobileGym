import type { Locale } from '@/os/locale';
import type { CalendarEvent } from '../types';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';

type EventText = Pick<CalendarEvent, 'title' | 'location' | 'description'>;

// Only localize unchanged fields of the two built-in examples. Edits and drafts
// keep their original values in the store, even when the display language changes.
export function eventText(id: string, text: EventText, locale: Locale): EventText {
    if (locale !== 'en') return text;
    if (id === 'fold_eval_weekly') {
        return {
            ...text,
            title: text.title === '周会—折叠屏评测' ? 'Weekly meeting — Foldable display evaluation' : text.title,
            location: text.location === '创新楼A305' ? 'Innovation Building, A305' : text.location,
        };
    }
    if (id === 'equipment_acceptance') {
        return {
            title: text.title === '设备验收' ? 'Equipment acceptance' : text.title,
            location: text.location === '科创路88号A座5层' ? '5F, Building A, 88 Kechuang Road' : text.location,
            description: text.description === '从南门进入' ? 'Enter through the south gate' : text.description,
        };
    }
    return text;
}

export function accountName(account: string | undefined, defaultName: string) {
    return account == null || account === strings.default_account || account === stringsEn.default_account
        ? defaultName : account;
}
