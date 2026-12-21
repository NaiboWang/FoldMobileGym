/**
 * Browser 字符串资源 — 对应 AOSP res/values/strings.xml
 */
export const strings = {
  app_name: 'Chrome',

  // ── BrowserHome ──
  search_or_enter_url: '搜索或输入网址',

  web_keyboard: '网页键盘输入',

  page_unavailable: "无法访问此网站",
  browser_start_hint: '无法启动本机浏览器。请检查 Chrome 或 Edge 是否已安装，然后重试。',
  page_connection_hint: "请检查网络连接，然后重新加载。",

  live_web_title: '实时网页',
  loading_web: '正在连接网站…',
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
