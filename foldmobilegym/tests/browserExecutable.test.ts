import { describe, expect, it } from 'vitest';
import { browserExecutable } from '../scripts/browser_executable.mjs';

const emptyCache = { executablePath: () => '/missing/cache/chrome' };
const only = (wanted: string) => (file: string) => file === wanted;

describe('live browser discovery after a skip-download installation', () => {
  it.each([
    ['win32', {}, 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
    ['win32', { LOCALAPPDATA: 'D:\\Local' }, 'D:\\Local\\Google\\Chrome\\Application\\chrome.exe'],
    ['darwin', {}, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    ['darwin', { HOME: '/Users/user' }, '/Users/user/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
    ['linux', {}, '/usr/bin/chromium'],
    ['linux', {}, '/usr/bin/google-chrome-stable'],
  ] as const)('uses installed browser on %s: %s %s', (platform, env, file) => {
    expect(browserExecutable(emptyCache, { platform, env, available: only(file) })).toBe(file);
  });
  it('can still find Chrome when the managed path lookup throws', () => {
    const client = { executablePath: () => { throw Error('no managed Chrome'); } };
    expect(browserExecutable(client, { env: {}, platform: 'linux', available: only('/usr/bin/google-chrome') })).toBe('/usr/bin/google-chrome');
  });
  it('prefers the managed browser unless the server has an explicit override', () => {
    const client = { executablePath: () => '/cache/chrome' };
    const available = () => true;
    expect(browserExecutable(client, { env: {}, available })).toBe('/cache/chrome');
    expect(browserExecutable(client, { env: { PUPPETEER_EXECUTABLE_PATH: '/opt/edge' }, available })).toBe('/opt/edge');
    expect(browserExecutable(client, { env: { FOLDAGENT_BROWSER_PATH: '/opt/fold', PUPPETEER_EXECUTABLE_PATH: '/opt/edge' }, available })).toBe('/opt/fold');
  });
  it('refuses to substitute a different browser for an invalid explicit path', () => {
    expect(() => browserExecutable(emptyCache, { env: { FOLDAGENT_BROWSER_PATH: '/bad' }, platform: 'linux', available: only('/usr/bin/chromium') })).toThrow(/Configured/);
    expect(() => browserExecutable(emptyCache, { env: {}, available: () => false })).toThrow(/FOLDAGENT_BROWSER_PATH/);
  });
});
