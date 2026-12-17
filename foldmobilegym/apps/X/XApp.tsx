import React, { useCallback, useEffect, useContext, useRef } from 'react';
import {
  MemoryRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
  Outlet,
  UNSAFE_NavigationContext,
} from 'react-router-dom';
import { IcTabHome, IcTabSearch, IcTabNotifications, IcTabMessages, IcTabGrok } from './res/icons';
import { useXStore } from './state';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { UserProfilePage } from './pages/UserProfilePage';
import { SearchInputPage } from './pages/SearchInputPage';
import { ComposePage } from './pages/ComposePage';
import { ChatPage } from './pages/ChatPage';
import { GrokPage } from './pages/GrokPage';
import { useAppNavigate } from './navigation';
import { useXGestures } from './hooks/useXGestures';
import { XDrawer } from './components/XDrawer';
import { XImageAttemptProvider } from './components/XImageAttemptProvider';
import { XRetweetSheet } from './components/XRetweetSheet';
import { getXSheet, getXChildPageKey } from './utils/overlayState';
import './overlays.css';
import { ReplyPage } from './pages/ReplyPage';
import { UserConnectionsPage } from './pages/UserConnectionsPage';
import { PostDetailsPage } from './pages/PostDetailsPage';
import { PostActivityPage } from './pages/PostActivityPage';
import { SettingsPage } from './pages/SettingsPage';
import { SettingsAccountPage } from './pages/SettingsAccountPage';
import { SettingsAccountInfoPage } from './pages/SettingsAccountInfoPage';
import { SettingsPrivacyPage } from './pages/SettingsPrivacyPage';
import { SettingsPrivacyAudiencePage } from './pages/SettingsPrivacyAudiencePage';
import { SettingsPrivacyYourPostsPage } from './pages/SettingsPrivacyYourPostsPage';
import { SettingsPrivacyChatPage } from './pages/SettingsPrivacyChatPage';
import { SettingsPrivacySpacePage } from './pages/SettingsPrivacySpacePage';
import { SettingsPrivacyFindContactsPage } from './pages/SettingsPrivacyFindContactsPage';
import { SettingsPrivacyAboutAccountPage } from './pages/SettingsPrivacyAboutAccountPage';
import { SettingsSeenContentPage } from './pages/SettingsSeenContentPage';
import { SettingsSeenExplorePage } from './pages/SettingsSeenExplorePage';
import { SettingsNotificationsPage } from './pages/SettingsNotificationsPage';
import { SettingsNotificationPreferencesPage } from './pages/SettingsNotificationPreferencesPage';
import { SettingsNotificationPushPage } from './pages/SettingsNotificationPushPage';
import { SettingsNotificationFilterPage } from './pages/SettingsNotificationFilterPage';
import { SettingsTimelinePage } from './pages/SettingsTimelinePage';
import { SettingsTimelineInteractionsPage } from './pages/SettingsTimelineInteractionsPage';
import { SettingsTimelineHomeTagsPage } from './pages/SettingsTimelineHomeTagsPage';
import { dimensToCssVars, themeToCssVars } from '../../os/utils/themeToCssVars';
import { applySkinToThemeColors } from '../../os/SkinService';
import { useDarkMode } from '../../os/hooks/useDarkMode';
import { manifest } from './manifest';
import { colors, colorsDark } from './res/colors';
import { colorStates, colorStatesDark } from './res/colors.states';
import { dimens } from './res/dimens';
import { anim } from './res/anim';
import { useAppNavigationHandler } from '../../os/hooks/useAppNavigationHandler';
import { useActivityId } from '../../os/ActivityContext';
import { AppNavigatorRegistry } from '../../os/AppNavigatorRegistry';

const XNavigationHandler: React.FC = () => {
  const activityId = useActivityId();
  const navigate = useNavigate();
  const location = useLocation();
  const { back } = useAppNavigate();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const historyIndexRef = useRef(0);

  useEffect(() => {
    const memoryNavigator = navigator as any;
    if (typeof memoryNavigator.index === 'number') {
      historyIndexRef.current = memoryNavigator.index;
    }
  }, [location, navigator]);

  const handleBackPress = useCallback((): boolean => {
    const memoryNavigator = navigator as any;
    const currentIndex =
      typeof memoryNavigator.index === 'number' ? memoryNavigator.index : historyIndexRef.current;
    if (currentIndex > 0 || getXSheet(location.pathname, location.search)) {
      back();
      return true;
    }
    return false;
  }, [back, navigator, location.pathname, location.search]);

  const handleNavigate = useCallback((path: string, navigateToPath: (nextPath: string) => void) => {
    // 拒绝非法地址（不做静默 normalize）
    try {
      // 如果是 '/?tab=foryou' 这种相对路径，需要拼接一个 dummy host 才能被 URL 解析
      const fullPath = path.startsWith('http') ? path : `http://local${path.startsWith('/') ? '' : '/'}${path}`;
      const url = new URL(fullPath);
      const pathname = url.pathname;

      const isValid =
        pathname === '/' || // 允许根路径，即使没有 tab（HomePage 有默认值）
        pathname === '/search' ||
        pathname === '/search/input' ||
        pathname === '/notifications' ||
        pathname === '/messages' ||
        pathname === '/grok' ||
        pathname.startsWith('/user/') ||
        pathname === '/profile' ||
        pathname === '/compose' ||
        pathname.startsWith('/reply/') ||
        pathname.startsWith('/connections/') ||
        pathname.startsWith('/messages/') ||
        pathname.startsWith('/status/') ||
        pathname === '/settings' ||
        pathname.startsWith('/settings/');

      if (!isValid) {

        console.error('[X.onNavigate] invalid path:', path);
        return;
      }

      if (/^\/status\/[^/]+\/activity$/.test(pathname) && !['quotes', 'retweets'].includes(url.searchParams.get('tab') || '')) {
        url.searchParams.set('tab', 'quotes'); navigateToPath(url.pathname + url.search); return;
      }
      navigateToPath(path);
    } catch {

      console.error('[X.onNavigate] invalid path:', path);
    }
  }, []);

  // Foreign-task shares must navigate this Activity, never the warm own-task X.
  useEffect(() => {
    const navFn = (path: string, opts?: { replace?: boolean }) => {
      handleNavigate(path, next => navigate(next, { replace: opts?.replace ?? true }));
    };
    AppNavigatorRegistry.registerActivity(activityId, { navigate: navFn, back: handleBackPress }, 'x');
    return () => AppNavigatorRegistry.unregisterActivity(activityId);
  }, [activityId, handleNavigate, handleBackPress, navigate]);

  useAppNavigationHandler('x', {
    onBack: handleBackPress,
    onNavigate: handleNavigate,
  });

  return null;
};

const ChildPageViewport: React.FC<React.PropsWithChildren<{ ownScroll?: boolean }>> = ({
  children,
  ownScroll = false,
}) => {
  const location = useLocation();
  const viewportKey = getXChildPageKey(location.pathname, location.search);

  return (
    <div
      key={viewportKey}
      className={`absolute inset-0 h-full w-full bg-app-bg ${
        ownScroll ? 'overflow-hidden' : 'overflow-y-auto no-scrollbar'
      }`}
      data-scroll-container={ownScroll ? undefined : 'main'}
      data-scroll-direction={ownScroll ? undefined : 'vertical'}
    >
      <XImageAttemptProvider>{children}</XImageAttemptProvider>
    </div>
  );
};

function withChildPageViewport(
  element: React.ReactElement,
  options?: { ownScroll?: boolean },
) {
  return <ChildPageViewport ownScroll={options?.ownScroll}>{element}</ChildPageViewport>;
}

const Layout = () => {
    const { pathname } = useLocation();
    const { bindTap } = useXGestures();
    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);
    const isDrawerOpen = searchParams.get('menu') === 'drawer';

    const tabs = [
      { id: 'home', path: '/', icon: IcTabHome, tapProps: bindTap('tab.home') },
      { id: 'search', path: '/search', icon: IcTabSearch, tapProps: bindTap('tab.search') },
      { id: 'grok', path: '/grok', icon: IcTabGrok, tapProps: bindTap('tab.grok') },
      {
        id: 'notifications',
        path: '/notifications',
        icon: IcTabNotifications,
        tapProps: bindTap('tab.notifications'),
      },
      { id: 'messages', path: '/messages', icon: IcTabMessages, tapProps: bindTap('tab.messages') },
    ] as const;

    const isHome = pathname === '/';
    const isSearch = pathname === '/search';
    const isGrok = pathname === '/grok';
    const isNotifications = pathname === '/notifications';
    const isMessages = pathname === '/messages';

    // Check if current path corresponds to one of the main tabs
    // We treat these as "root" tabs that stay mounted
    const isMainTab = isHome || isSearch || isGrok || isNotifications || isMessages;

    return (
        <div className="relative h-full flex flex-col bg-app-bg text-app-text">
            <XDrawer isOpen={isDrawerOpen} />
            <div className="flex-1 overflow-hidden relative">
                {/* Main Tabs - Persistent (Hidden when not active) */}
                {/* Keep the timeline laid out behind details. display:none reports zero-height
                    rows to the virtualizer and corrupts its scroll offsets on return. */}
                <div
                    className="absolute inset-0 h-full w-full overflow-hidden"
                    style={{
                      visibility: isHome ? 'visible' : 'hidden',
                      pointerEvents: isHome ? 'auto' : 'none',
                    }}
                    inert={!isHome}
                    aria-hidden={!isHome}
                >
                    <XImageAttemptProvider active={isHome}><HomePage isActive={isHome} /></XImageAttemptProvider>
                </div>
                <div
                    className="absolute inset-0 h-full w-full overflow-y-auto no-scrollbar"
                    style={{
                      visibility: isSearch ? 'visible' : 'hidden',
                      display: isSearch ? 'block' : 'none',
                      pointerEvents: isSearch ? 'auto' : 'none',
                    }}
                    aria-hidden={!isSearch}
                    data-scroll-container={isSearch ? 'main' : undefined}
                    data-scroll-direction={isSearch ? 'vertical' : undefined}
                >
                    <XImageAttemptProvider active={isSearch}><SearchPage isActive={isSearch} /></XImageAttemptProvider>
                </div>
                <div
                    className="absolute inset-0 h-full w-full overflow-y-auto no-scrollbar"
                    style={{
                      visibility: isGrok ? 'visible' : 'hidden',
                      display: isGrok ? 'block' : 'none',
                      pointerEvents: isGrok ? 'auto' : 'none',
                    }}
                    aria-hidden={!isGrok}
                    data-scroll-container={isGrok ? 'main' : undefined}
                    data-scroll-direction={isGrok ? 'vertical' : undefined}
                >
                    <XImageAttemptProvider active={isGrok}><GrokPage isActive={isGrok} /></XImageAttemptProvider>
                </div>
                <div
                    className="absolute inset-0 h-full w-full overflow-y-auto no-scrollbar"
                    style={{
                      visibility: isNotifications ? 'visible' : 'hidden',
                      display: isNotifications ? 'block' : 'none',
                      pointerEvents: isNotifications ? 'auto' : 'none',
                    }}
                    aria-hidden={!isNotifications}
                    data-scroll-container={isNotifications ? 'main' : undefined}
                    data-scroll-direction={isNotifications ? 'vertical' : undefined}
                >
                    <XImageAttemptProvider active={isNotifications}><NotificationsPage isActive={isNotifications} /></XImageAttemptProvider>
                </div>
                <div
                    className="absolute inset-0 h-full w-full overflow-y-auto no-scrollbar"
                    style={{
                      visibility: isMessages ? 'visible' : 'hidden',
                      display: isMessages ? 'block' : 'none',
                      pointerEvents: isMessages ? 'auto' : 'none',
                    }}
                    aria-hidden={!isMessages}
                    data-scroll-container={isMessages ? 'main' : undefined}
                    data-scroll-direction={isMessages ? 'vertical' : undefined}
                >
                    <XImageAttemptProvider active={isMessages}><MessagesPage isActive={isMessages} /></XImageAttemptProvider>
                </div>

            </div>
            
            {/* Reserve the bottom bar's height so opening details at the very end
                of the timeline never clamps its scroll position. */}
            <div inert={!isMainTab} aria-hidden={!isMainTab} style={{ visibility: isMainTab ? 'visible' : 'hidden' }}
                className="w-full border-t border-app-border flex items-center justify-around bg-app-bg shrink-0 z-50 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2">
                {tabs.map(tab => {
                    const Icon = tab.icon;
                    const isActive = pathname === tab.path;
                    return (
                        <div 
                            key={tab.id} 
                            {...tab.tapProps}
                            className={`p-2 ${isActive ? 'text-app-text' : 'text-app-text-muted cursor-pointer'}`}
                        >
                            <Icon 
                                className="w-7 h-7" 
                                strokeWidth={isActive ? 2.5 : 2} 
                                fill={isActive && tab.id === 'home' ? 'currentColor' : 'none'}
                            />
                        </div>
                    );
                })}
                </div>
            {/* Child pages cover the whole viewport, including the bottom bar. */}
            {!isMainTab && <Outlet />}
            
            {/* Home FAB 已迁移到 HomePage（便于工具链将触发点映射到 '/'） */}
        </div>
    );
};



const XRouteSurface: React.FC<React.PropsWithChildren> = ({ children }) => {
  const location = useLocation();
  return <><div data-x-route-background inert={getXSheet(location.pathname, location.search) === 'retweet'} className="h-full w-full">{children}</div><XRetweetSheet /></>;
};

export const XApp: React.FC = () => {
  const { isDark } = useDarkMode();
  const themeColors = isDark
    ? { ...manifest.theme.colors, ...(manifest.theme.colorsDark ?? {}) }
    : manifest.theme.colors;
  const appColors = isDark ? { ...colors, ...colorsDark } : colors;
  const appColorStates = isDark ? { ...colorStates, ...colorStatesDark } : colorStates;
  const cssVars = {
    ...themeToCssVars(applySkinToThemeColors(themeColors)),
    ...dimensToCssVars(appColors, { prefix: '--app-c-' }),
    ...dimensToCssVars(appColorStates, { prefix: '--app-cs-' }),
    ...dimensToCssVars(dimens),
    ...dimensToCssVars(anim, { prefix: '--app-' }),
  };

  // Trigger async data loading on mount
  const loadData = useXStore(s => s._loadData);
  useEffect(() => { loadData(); }, [loadData]);

  return (
    <div className="h-full w-full" style={cssVars as React.CSSProperties}>
      <MemoryRouter initialEntries={['/?tab=foryou']}>
        <div className="relative h-full w-full">
          <XNavigationHandler />
          <XRouteSurface>
          <Routes>
            <Route path="/compose" element={<ComposePage />} />
            <Route path="/messages/:id" element={<ChatPage />} />
            <Route path="/" element={<Layout />}>
              <Route index element={<div />} />
              <Route path="search" element={<div />} />
              <Route path="grok" element={<div />} />
              <Route path="notifications" element={<div />} />
              <Route path="messages" element={<div />} />
              <Route path="profile" element={withChildPageViewport(<ProfilePage />)} />
              <Route path="user/:id" element={withChildPageViewport(<UserProfilePage />)} />
              <Route path="connections/:id" element={withChildPageViewport(<UserConnectionsPage />)} />
              <Route
                path="search/input"
                element={withChildPageViewport(<SearchInputPage />, { ownScroll: true })}
              />
              <Route path="reply/:id" element={withChildPageViewport(<ReplyPage />, { ownScroll: true })} />
              <Route path="status/:id" element={withChildPageViewport(<PostDetailsPage />, { ownScroll: true })} />
              <Route
                path="status/:id/activity"
                element={withChildPageViewport(<PostActivityPage />, { ownScroll: true })}
              />
              <Route path="settings" element={withChildPageViewport(<SettingsPage />)} />
              <Route path="settings/account" element={withChildPageViewport(<SettingsAccountPage />)} />
              <Route
                path="settings/account/info"
                element={withChildPageViewport(<SettingsAccountInfoPage />)}
              />
              <Route path="settings/privacy" element={withChildPageViewport(<SettingsPrivacyPage />)} />
              <Route
                path="settings/privacy/audience"
                element={withChildPageViewport(<SettingsPrivacyAudiencePage />)}
              />
              <Route
                path="settings/privacy/your-posts"
                element={withChildPageViewport(<SettingsPrivacyYourPostsPage />)}
              />
              <Route
                path="settings/privacy/chat"
                element={withChildPageViewport(<SettingsPrivacyChatPage />)}
              />
              <Route
                path="settings/privacy/space"
                element={withChildPageViewport(<SettingsPrivacySpacePage />)}
              />
              <Route
                path="settings/privacy/find-contacts"
                element={withChildPageViewport(<SettingsPrivacyFindContactsPage />)}
              />
              <Route
                path="settings/privacy/about-account"
                element={withChildPageViewport(<SettingsPrivacyAboutAccountPage />)}
              />
              <Route
                path="settings/privacy/seen"
                element={withChildPageViewport(<SettingsSeenContentPage />)}
              />
              <Route
                path="settings/privacy/seen/explore"
                element={withChildPageViewport(<SettingsSeenExplorePage />)}
              />
              <Route
                path="settings/notifications"
                element={withChildPageViewport(<SettingsNotificationsPage />)}
              />
              <Route
                path="settings/notifications/preferences"
                element={withChildPageViewport(<SettingsNotificationPreferencesPage />)}
              />
              <Route
                path="settings/notifications/preferences/push"
                element={withChildPageViewport(<SettingsNotificationPushPage />)}
              />
              <Route
                path="settings/notifications/filter"
                element={withChildPageViewport(<SettingsNotificationFilterPage />)}
              />
              <Route path="settings/timeline" element={withChildPageViewport(<SettingsTimelinePage />)} />
              <Route
                path="settings/timeline/interactions"
                element={withChildPageViewport(<SettingsTimelineInteractionsPage />)}
              />
              <Route
                path="settings/timeline/home-tags"
                element={withChildPageViewport(<SettingsTimelineHomeTagsPage />)}
              />
            </Route>
          </Routes>
          </XRouteSurface>
        </div>
      </MemoryRouter>
    </div>
  );
};

export default XApp;
