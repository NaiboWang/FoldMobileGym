import type { StringKey } from './strings';

export const stringsEn: Partial<Record<StringKey, string>> = {
  app_name: 'Google Chrome',

  // ── BrowserHome ──
  search_or_enter_url: 'Search or enter URL',

  web_keyboard: 'Web page keyboard input',

  page_unavailable: "This site can't be reached",
  browser_start_hint: 'The local browser could not start. Check that Chrome or Edge is installed, then try again.',
  page_connection_hint: "Check your connection, then reload the page.",

  live_web_title: 'Live web page',
  loading_web: 'Connecting to website…',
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
