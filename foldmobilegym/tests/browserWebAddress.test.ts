import { describe, expect, it } from 'vitest';
import { externalBrowserAddress, resolveBrowserAddress, prefersIsolatedBrowsing } from '../system/Browser/webAddress';

describe('browser address input', () => {
  it.each([
    [' example.com/read?q=1#part ', 'https://example.com/read?q=1#part'],
    ['EXAMPLE.com', 'https://example.com/'],
    ['//example.com/page', 'https://example.com/page'],
    ['例子.测试/文档', 'https://xn--fsqu00a.xn--0zwm56d/%E6%96%87%E6%A1%A3'],
    ['http://127.0.0.1:7020/fixture', 'http://127.0.0.1:7020/fixture'],
    ['benchmark://qinghe_print', 'benchmark://qinghe_print'],
    ['foldable screen', 'https://www.baidu.com/s?wd=foldable%20screen'],
  ])('resolves %s', (input, expected) => expect(resolveBrowserAddress(input)).toBe(expected));

  it.each(['', 'javascript:alert(1)', 'data:text/html,hi', 'file:///etc/passwd', 'http://',
    'https://user:secret@example.com', 'https://example.com\\@evil.test', 'https://example.com\n/path'])('rejects %s', (input) => {
    expect(resolveBrowserAddress(input)).toBeNull();
    expect(externalBrowserAddress(input)).toBeNull();
  });

  it('does not load an offline route or unqualified hostname into a live frame', () => {
    expect(externalBrowserAddress('benchmark://qinghe_print')).toBeNull();
    expect(externalBrowserAddress('example.com')).toBeNull();
  });
});

describe('Baidu first-party browsing', () => {
  it.each(['https://www.baidu.com/', 'https://www.baidu.com/s?wd=test', 'https://m.baidu.com/'])('uses isolated mode for %s', value => {
    expect(prefersIsolatedBrowsing(value)).toBe(true);
  });
  it.each(['https://baidu.com.attacker.invalid/', 'https://example.com/?next=baidu.com', 'benchmark://qinghe_print'])('does not misclassify %s', value => {
    expect(prefersIsolatedBrowsing(value)).toBe(false);
  });
  it('encodes Chinese search terms as a query, without treating them as an address', () => {
    expect(resolveBrowserAddress('折叠屏 手机')).toBe('https://www.baidu.com/s?wd='+encodeURIComponent('折叠屏 手机'));
  });
});
