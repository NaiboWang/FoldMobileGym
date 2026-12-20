import { expect, it } from 'vitest';
import { offlineLabel } from '../apps/Map/utils/offlineControls';

it('translates only the map data label while preserving every attribution and code', () => {
  expect(offlineLabel('地图数据 ©2026 GS(2011)6020')).toBe('Map data ©2026 GS(2011)6020');
  expect(offlineLabel('地图数据 ©2026 供应方, GS(2011)6020')).toBe('Map data ©2026 供应方, GS(2011)6020');
  expect(offlineLabel('©2026 地图数据')).toBe('©2026 地图数据');
  expect(offlineLabel('条款（在新标签页中打开）')).toBe('Terms (opens in a new tab)');
  expect(offlineLabel('键盘快捷键')).toBe('Keyboard shortcuts');
});

it('handles dynamic units, keyboard actions and nonbreaking spaces', () => {
  expect(offlineLabel('地图比例：每 55 像素 50 米')).toBe('Map scale: 50 m per 55 pixels');
  expect(offlineLabel('0.5 公里\u00a0')).toBe('0.5 km\u00a0');
  expect(offlineLabel('右移 75%.')).toBe('Pan right 75%.');
  expect(offlineLabel('向左箭头')).toBe('Left arrow');
  expect(offlineLabel('北京南站')).toBe('北京南站');
  expect(offlineLabel('Keyboard shortcuts')).toBe('Keyboard shortcuts');
});
