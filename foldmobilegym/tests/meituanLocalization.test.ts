import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { strings } from '../apps/MeituanWaimai/res/strings';
import { stringsEn } from '../apps/MeituanWaimai/res/strings.en';
import { resolveMeituanShops } from '../apps/MeituanWaimai/data';
import { catalogText, localizeShop } from '../apps/MeituanWaimai/catalogLocale';

describe('Meituan localized interface resources', () => {
  it('provides a nonempty English entry for every resource key', () => {
    expect(Object.keys(stringsEn).sort()).toEqual(Object.keys(strings).sort());
    expect(Object.values(stringsEn).every(value => value.trim().length > 0)).toBe(true);
    expect(Object.values(stringsEn).join(' ')).not.toMatch(/\p{Script=Han}/u);
  });
  it('translates every built-in shop, dish and note without changing checkout data', () => {
    const source = resolveMeituanShops();
    const before = structuredClone(source);
    for (const shop of source) {
      const en = localizeShop(shop, stringsEn);
      expect([en.name, en.category, en.sales, en.time, ...en.dishes.flatMap(d => [d.name, d.note])].join(' '))
        .not.toMatch(/\p{Script=Han}/u);
      expect(catalogText(shop.name, stringsEn)).toBe(en.name);
      expect(localizeShop(shop, strings)).toMatchObject(shop);
      expect(en.dishes.map(d => [d.id, d.price])).toEqual(shop.dishes.map(d => [d.id, d.price]));
    }
    expect(source).toEqual(before);
  });
  it('supports bilingual search and preserves custom names even when IDs match', () => {
    const rice = resolveMeituanShops().find(shop => shop.id === 'rice')!;
    for (const t of [strings, stringsEn]) {
      const { searchText } = localizeShop(rice, t);
      expect(searchText).toContain('crispy chicken');
      expect(searchText).toContain('香酥鸡排饭');
    }
    const custom = { ...rice, name: 'Custom', dishes: [{ ...rice.dishes[0], name: 'Special', note: 'Seasonal' }] };
    expect(localizeShop(custom, stringsEn)).toMatchObject({ name: custom.name, dishes: custom.dishes });
  });
  it('localizes the home, menu and cart chrome', () => {
    for (const key of ['location', 'address', 'search', 'promo', 'promoDetail', 'promoTitleLineOne',
      'promoTitleLineTwo', 'recommended', 'food', 'drinks', 'nearby', 'freeDelivery', 'clear', 'cart'] as const) {
      expect(stringsEn[key]).not.toBe(strings[key]);
    }
  });
  it('does not bypass the locale resolver or retain the hardcoded hero/menu headings', () => {
    const source = readFileSync(new URL('../apps/MeituanWaimai/MeituanWaimaiApp.tsx', import.meta.url), 'utf8');
    expect(source).not.toMatch(/\{s\./);
    expect(source).not.toContain('想吃什么，<br/>现在就点');
    expect(source).not.toContain('<h2>热销推荐</h2>');
  });
  it('has singular item units and does not round order cards to tenths', () => {
    expect(stringsEn.item).toBe('item');
    expect(stringsEn.orderItem).toBe('item');
    const source = readFileSync(new URL('../apps/MeituanWaimai/MeituanWaimaiApp.tsx', import.meta.url), 'utf8');
    expect(source).not.toContain('order.total.toFixed(1)');
    expect(source).toContain('order.total.toFixed(2)');
  });
});
