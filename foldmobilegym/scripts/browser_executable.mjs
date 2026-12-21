/** Resolve a browser on the machine running Vite, never from a web request. */
import { accessSync, constants, statSync } from 'node:fs';
import path from 'node:path';

function executable(file) {
  if (!file) return false;
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch { return false; }
}

function systemPaths(platform, env) {
  if (platform === 'win32') {
    const roots = [env.ProgramFiles, env['ProgramFiles(x86)'], env.ProgramW6432,
      env.LOCALAPPDATA, 'C:\\Program Files', 'C:\\Program Files (x86)'];
    return [...new Set(roots)].filter(root => root && path.win32.isAbsolute(root)).flatMap(root => [
      path.win32.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.win32.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ]);
  }
  if (platform === 'darwin') {
    const roots = ['/Applications'];
    if (env.HOME && path.posix.isAbsolute(env.HOME)) roots.push(path.posix.join(env.HOME, 'Applications'));
    return roots.flatMap(root => ['Google Chrome', 'Microsoft Edge', 'Chromium'].map(
      name => `${root}/${name}.app/Contents/MacOS/${name}`));
  }
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
    '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable', '/snap/bin/chromium'];
}

export function browserExecutable(puppeteer, { env = process.env, platform = process.platform, available = executable } = {}) {
  const override = env.FOLDAGENT_BROWSER_PATH || env.PUPPETEER_EXECUTABLE_PATH;
  if (override) {
    if (!available(override)) throw new Error('Configured browser executable not found');
    return override;
  }
  // Prefer the matching managed browser. README installs skip this download.
  let cached;
  try { cached = puppeteer.executablePath(); } catch { /* No managed browser. */ }
  if (cached && available(cached)) return cached;
  const installed = systemPaths(platform, env).find(available);
  if (!installed) throw new Error('No Chrome, Edge or Chromium found. Set FOLDAGENT_BROWSER_PATH.');
  return installed;
}

export async function launchIsolatedBrowser() {
  const { default: puppeteer } = await import('puppeteer');
  return puppeteer.launch({ headless: true, executablePath: browserExecutable(puppeteer) });
}
