import { describe, expect, it } from 'vitest';
import { fromLocalParts } from '../os/TimeService';
import { resolveAppStrings } from '../os/useAppStrings';
import { strings } from '../system/Calendar/res/strings';
import { stringsEn } from '../system/Calendar/res/strings.en';
import { getSolarTerms, LUNAR_FESTIVALS, PUBLIC_HOLIDAYS } from '../system/Calendar/data/calendarData2026';
import { lunarNamesEn } from '../system/Calendar/res/lunar.en';
import { generateWeekDays, getLunarFullInfo, getLunarInfo, weekdayLabels } from '../system/Calendar/utils/calendarUtils';
import { accountName, eventText } from '../system/Calendar/utils/eventText';
import { localizeCallLogText } from '../system/Contacts/utils/localizedText';

describe('Calendar language switching', () => {
  const en = resolveAppStrings(strings, stringsEn, 'en');
  const festival = fromLocalParts(2026, 8, 25);

  it('has English resources for all labels and named dates', () => {
    expect(Object.keys(stringsEn).sort()).toEqual(Object.keys(strings).sort());
    for (const table of [PUBLIC_HOLIDAYS, LUNAR_FESTIVALS, getSolarTerms(2026)]) {
      for (const name of Object.values(table)) expect(lunarNamesEn[name]?.[0]).toBeTruthy();
    }
    expect(Object.values(en).join('')).not.toMatch(/\p{Script=Han}/u);
  });

  it('keeps the weekday order and translates week cells and work markers', () => {
    for (const start of ['monday', 'sunday'] as const) {
      const days = generateWeekDays(festival, start, weekdayLabels(en, start), 'en');
      expect(days[0].weekDay).toBe(start === 'sunday' ? 'Sun' : 'Mon');
      expect(days.map(day => day.lunarLabel)).toContain('Mid-Autumn Festival');
    }
    expect(getLunarInfo(festival, 'en').isRestDay).toBe(true);
    expect(getLunarInfo(fromLocalParts(2026, 8, 20), 'en').isWorkDay).toBe(true);
    expect([en.badge_work, en.badge_rest]).toEqual(['Work', 'Off']);
  });

  it('translates dates without changing the cached Chinese labels', () => {
    expect(getLunarInfo(festival, 'en', true).label).toBe('Mid-Aut.');
    expect(getLunarFullInfo(festival, 'en')).toEqual({ title: 'Month 8, Day 15', subtitle: 'Year of the Fire Horse' });
    expect(getLunarInfo(festival, 'zh-Hans').label).toBe('中秋节');
    expect(getLunarFullInfo(festival, 'zh-Hans').title).toBe('八月十五');
    for (let day = 1; day <= 365; day++) {
      const date = fromLocalParts(2026, 0, day);
      for (const compact of [true, false]) {
        const { label, monthName } = getLunarInfo(date, 'en', compact);
        expect(label + monthName).not.toMatch(/\p{Script=Han}/u);
      }
    }
  });

  it('only translates unchanged sample fields and built-in accounts', () => {
    const text = Object.freeze({ title: '设备验收', location: '我的地点' });
    expect(eventText('equipment_acceptance', text, 'en')).toMatchObject({ title: 'Equipment acceptance', location: text.location });
    expect(eventText('user', text, 'en')).toEqual(text);
    expect(eventText('equipment_acceptance', text, 'zh-Hans')).toEqual(text);
    expect(accountName('小米日历', en.default_account)).toBe('Mi Calendar');
    expect(accountName('My account', en.default_account)).toBe('My account');
  });

  it('also translates call log dates while preserving other text', () => {
    expect(localizeCallLogText('2月7日', 'en')).toBe('2/7');
    expect(localizeCallLogText('2月7日', 'zh-Hans')).toBe('2月7日');
    expect(localizeCallLogText('09:30', 'en')).toBe('09:30');
  });
});
