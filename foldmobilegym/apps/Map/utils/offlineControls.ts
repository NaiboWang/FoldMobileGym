import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';

// The cached SDK is zh-CN only. Translate its UI, not geographic labels,
// user content, copyright notices, registration codes or link destinations.
const labels = new Map<string, string>();
for (const [key, value] of Object.entries(stringsEn)) {
  if (key.startsWith('sdk_') && value) labels.set(strings[key as keyof typeof strings], value);
}

export function offlineLabel(input: string): string {
  const text = input.trim();
  if (!text || !/[\u3400-\u9fff]/u.test(text)) return input;
  let result = labels.get(text);
  if (!result && text.startsWith(`${strings.sdk_data} ©`)) {
    result = stringsEn.sdk_data + text.slice(strings.sdk_data.length);
  }
  const action = text.match(/^(左移|右移|上移|下移|放大|缩小)( 75%)?(\.)?$/u);
  if (action) result = `${labels.get(action[1])}${action[2] ?? ''}${action[3] ?? ''}`;
  const scale = text.match(/^(?:地图比例：每 (\d+) 像素 )?([\d.,]+) (米|公里|英尺|英里)$/u);
  if (scale) {
    const distance = `${scale[2]} ${labels.get(scale[3])}`;
    result = scale[1] ? stringsEn.sdk_scale?.replace('{pixels}', scale[1]).replace('{distance}', distance) : distance;
  }
  return result ? input.replace(text, () => result) : input;
}

export function localizeOfflineControls(root: HTMLElement) {
  const attrs = ['title', 'aria-label', 'alt'];
  // Save only the exact fields changed, so switching language on the reusable
  // canvas restores the SDK originals without overwriting later SDK changes.
  const originals = new WeakMap<Node, Map<string, [string, string]>>();
  function update(node: Node, attr: string, restore: boolean) {
    const current = attr ? (node as Element).getAttribute(attr) : node.nodeValue;
    if (!current) return;
    if (current.trim() === strings.sdk_home && node.parentElement?.tagName !== 'KBD') return;
    const previous = originals.get(node)?.get(attr);
    if (restore && previous?.[1] !== current) return;
    const next = restore ? previous![0] : offlineLabel(current);
    if (next === current) return;
    if (!restore) {
      if (!originals.has(node)) originals.set(node, new Map());
      originals.get(node)!.set(attr, [current, next]);
    }
    if (attr) (node as Element).setAttribute(attr, next);
    else node.nodeValue = next;
  }
  function visit(node: Node, restore = false) {
    if (node.nodeType === Node.TEXT_NODE) update(node, '', restore);
    if (node instanceof Element) {
      if (node.matches('style,script')) return;
      for (const attr of attrs) update(node, attr, restore);
      for (const child of node.childNodes) visit(child, restore);
    }
  }
  visit(root);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') {
        for (const child of record.addedNodes) visit(child);
      } else update(record.target, record.attributeName ?? '', false);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributeFilter: attrs });
  return () => { observer.disconnect(); visit(root, true); };
}
