import { createContext, type MutableRefObject } from 'react';
export type LiveNavigation = { url: string; canGoBack: boolean; canGoForward: boolean };
export type LiveControls = { command: (type: 'back' | 'forward' | 'reload') => void };
export const LiveBrowserContext = createContext<{
  controls: MutableRefObject<LiveControls | null>;
  report: (navigation: LiveNavigation | null) => void;
} | null>(null);
