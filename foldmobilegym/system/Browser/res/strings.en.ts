import type { StringKey } from './strings';

export const stringsEn: Partial<Record<StringKey, string>> = {
  app_name: 'Google Chrome',

  // ── BrowserHome ──
  search_or_enter_url: 'Search or enter URL',

  isolated_browser: 'Isolated browsing',
  embed_mode: 'Embedded mode',
  isolated_unavailable: 'Isolated browsing is unavailable. Use the local dev/preview server with Chromium installed.',
  retry_web: 'Retry',
  web_keyboard: 'Web page keyboard input',

  live_demo: 'Project Website (Online)',
  live_web_title: 'Live web page',
  loading_web: 'Connecting to website…',
  slow_web: 'Still loading. You can also open it externally.',
  embedded_web_hint: 'Blank page? The site may block embedding.',
  open_externally: 'Open externally',
  unavailable_address: 'Cannot open this address. Enter a valid HTTP or HTTPS URL.',

  // ── TabsOverlay ──
  tabs: 'Tabs',
  new_tab: 'New Tab',

  // ── BrowserContent ──
  home_page: 'Home',
  close_tab: 'Close tab: {{title}}',
  close_tabs: 'Close tab overview',
  go_back: 'Back',
  go_forward: 'Forward',
  reload_page: 'Reload page',
  navigate_address: 'Go to address',
  bookmark_add: 'Add bookmark',
  bookmark_saved: 'Bookmark saved',
};
