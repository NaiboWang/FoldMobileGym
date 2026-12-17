import { describe, expect, it } from 'vitest';
import { englishCatalogText } from '../apps/Taobao/catalogLocale';
import { TAOBAO_CONFIG } from '../apps/Taobao/data';
import { filterAndSortTaobaoProducts } from '../apps/Taobao/searchModel';
import { formatTaobaoVariant } from '../apps/Taobao/skuModel';
import { samplesEn as books } from '../apps/WechatReading/res/samples.en';
import reading from '../apps/WechatReading/data/defaults.json';
import { samplesEn as chat, sampleMessage } from '../apps/Wechat/res/samples.en';
import { OS_EN } from '../os/i18n/en';

describe('English UI and built-in content', () => {
  it('covers default Taobao products, shops, offers and cart options', () => {
    const values = TAOBAO_CONFIG.products.flatMap(p => [
      p.title, p.tag, p.shop, ...(p.variants ?? []).map(formatTaobaoVariant),
    ]);
    values.push(...TAOBAO_CONFIG.cartItems.map(row => row.sku));
    for (const value of values) expect(englishCatalogText(value)).not.toMatch(/\p{Script=Han}/u);
    expect(englishCatalogText('自定义商品')).toBe('自定义商品');
  });

  it('finds the same original products by English or Chinese names', () => {
    const products = TAOBAO_CONFIG.products;
    for (const query of ['MONITOR', '显示器', 'Digital Lab']) {
      expect(filterAndSortTaobaoProducts(products, query, 'default')[0]).toBe(products[0]);
    }
  });

  it('covers all built-in books and authors', () => {
    for (const { title, author } of reading.store) {
      expect(books.get(title)).toBeTruthy();
      expect(books.get(author)).toBeTruthy();
    }
  });

  it('does not translate a new or edited WeChat message matching sample text', () => {
    const display = (text: string) => chat.get(text) ?? text;
    expect(sampleMessage({ id: 'm3', content: '你好' }, display)).toBe('Hello');
    expect(sampleMessage({ id: 'new', content: '你好' }, display)).toBe('你好');
    expect(sampleMessage({ id: 'm3', content: '已提交。' }, display)).toBe('已提交。');
  });

  it('provides English edge panel drag targets', () => {
    for (const key of ['打开 Edge Panel', '放到左侧', '放到右侧', '添加为第三窗口']) {
      expect(OS_EN[key]).toMatch(/^[a-z ]+$/i);
    }
  });
});
