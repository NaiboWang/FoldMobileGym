/** Resolve only user-entered web addresses; never hand executable URLs to a frame. */
export function resolveBrowserAddress(input: string): string | null {
  const value = input.trim();
  if (!value || /[\u0000-\u001f\u007f]/u.test(value)) return null;
  if (/^benchmark:\/\/[a-z0-9_-]+$/i.test(value)) return value;
  if (/^https?:\/\//i.test(value)) return externalBrowserAddress(value);
  if (value.startsWith('//')) return externalBrowserAddress(`https:${value}`);
  const host = value.split(/[/?#]/, 1)[0];
  if (!/\s/u.test(value) && !host.includes('@') && /^(?:[^:@]+\.[^:@]+|localhost|\[[\da-f:]+\])(?::\d+)?$/iu.test(host)) {
    return externalBrowserAddress(`https://${value}`);
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) return null;
  return `https://www.baidu.com/s?wd=${encodeURIComponent(value)}`;
}

/** Revalidate imported/persisted tab state at the actual network sink. */
export function externalBrowserAddress(value: string): string | null {
  if (!/^https?:\/\//i.test(value) || /[\s\\\u0000-\u001f\u007f]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** Search pages require first-party storage and navigation, not an opaque iframe. */
export function prefersIsolatedBrowsing(value: string): boolean {
  const address = externalBrowserAddress(value);
  if (!address) return false;
  const host = new URL(address).hostname.toLowerCase();
  return host === 'baidu.com' || host.endsWith('.baidu.com');
}
