/**
 * Browser 字符串资源 — 对应 AOSP res/values/strings.xml
 */
export const strings = {
  app_name: 'Chrome',

  // ── BrowserHome ──
  search_or_enter_url: '搜索或输入网址',

  isolated_browser: '独立浏览模式',
  embed_mode: '返回嵌入模式',
  isolated_unavailable: '独立浏览不可用，请确认使用本机开发或预览服务，并已安装 Chromium。',
  retry_web: '重试',
  web_keyboard: '网页键盘输入',

  live_demo: '项目网站（联网）',
  live_web_title: '实时网页',
  loading_web: '正在连接网站…',
  slow_web: '加载较慢；也可在外部打开。',
  embedded_web_hint: '若页面空白，网站可能不允许嵌入。',
  open_externally: '在外部打开',
  unavailable_address: '无法打开此地址。请输入有效的 HTTP 或 HTTPS 网址。',

  // ── TabsOverlay ──
  tabs: '标签页',
  new_tab: '新标签页',

  // ── BrowserContent ──
  home_page: '主页',
  close_tab: '关闭标签页：{{title}}',
  close_tabs: '关闭标签页概览',
  go_back: '后退',
  go_forward: '前进',
  reload_page: '刷新网页',
  navigate_address: '前往网址',
  bookmark_add: '添加书签',
  bookmark_saved: '已保存书签',
} as const;

export type StringKey = keyof typeof strings;
