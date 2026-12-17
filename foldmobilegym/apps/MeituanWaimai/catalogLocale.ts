import { strings } from './res/strings';
import { stringsEn } from './res/strings.en';
import type { Shop } from './types';

// Match actual text, since a scenario can replace a shop or dish under the same ID.
const catalogKeys = [
  'shopOne', 'shopTwo', 'shopThree', 'shopFour',
  'dishOne', 'dishTwo', 'dishThree', 'dishFour', 'dishFive', 'dishSix', 'dishSeven', 'dishEight', 'dishNine',
  'chickenNote', 'beefNote', 'doubleNote', 'saladNote', 'yogurtNote', 'mangoNote', 'teaYogurtNote',
  'waterNote', 'milkNote', 'bananaNote',
] as const;
const labels = new Map(catalogKeys.map(key => [strings[key], key]));

export function catalogText(text: string, t: typeof strings): string {
  const key = labels.get(text);
  return key ? t[key] : text;
}

export function localizeShop(shop: Shop, t: typeof strings) {
  // Keep searches valid when switching languages with a query already entered.
  const names = [shop.name, ...shop.dishes.map(dish => dish.name)];
  return {
    ...shop,
    searchText: names.flatMap(name => [name, catalogText(name, stringsEn)]).join(' ').toLowerCase(),
    name: catalogText(shop.name, t),
    category: shop.category === strings[shop.categoryId] ? t[shop.categoryId] : shop.category,
    sales: shop.sales?.replace(/^月售 (\d+\+?)$/, (_, count) => t.monthlySales.replace('{count}', count)),
    time: shop.time?.replace(/^约 (\d+) 分钟$/, (_, count) => t.deliveryMinutes.replace('{count}', count)),
    dishes: shop.dishes.map(dish => ({
      ...dish, name: catalogText(dish.name, t), note: catalogText(dish.note, t),
    })),
  };
}
