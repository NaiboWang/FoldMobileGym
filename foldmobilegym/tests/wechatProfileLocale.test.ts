import { describe, expect, it } from 'vitest';
import { sampleMoment, samplesEn } from '../apps/Wechat/res/samples.en';
import defaults from '../apps/Wechat/data/defaults.json';
import { profileText, regionText } from '../apps/Wechat/res/profileText';

describe('WeChat profile localization', () => {
  it('renders every built-in profile in English', () => {
    for (const profile of [defaults.user, ...defaults.contacts, ...defaults.nearbyPeople]) {
      const values = profileText(profile, 'en');
      expect(values.name).toBeTruthy();
      expect(values.region).toBeTruthy();
      expect(Object.values(values).join(' '), profile.wxid).not.toMatch(/\p{Script=Han}/u);
    }
  });

  it('keeps original profile data when switching back to Chinese', () => {
    const user = { ...defaults.user };
    expect(profileText(user, 'en')).toMatchObject({
      name: 'Xiaoming', signature: 'This is my status.', region: 'Beijing, Mainland China',
    });
    expect(profileText(user, 'zh-Hans')).toMatchObject({
      name: '小明', signature: '这是我的签名', region: '中国大陆 北京',
    });
    expect(user).toEqual(defaults.user);
  });

  it('preserves edited names and statuses even when they match other examples', () => {
    const changes = { name: '张伟', signature: '你好' };
    expect(profileText({ ...defaults.user, ...changes }, 'en')).toMatchObject(changes);
    expect(profileText({ ...defaults.user, wxid: 'custom' }, 'en').name).toBe('小明');
    expect(profileText({ ...defaults.user, signature: '' }, 'en').signature).toBe('');
  });

  it('only translates the built-in posts on a profile timeline', () => {
    const display = (value: string) => samplesEn.get(value) ?? value;
    for (const post of defaults.moments) {
      expect(sampleMoment(post, display)).not.toMatch(/\p{Script=Han}/u);
    }
    const post = defaults.moments[0];
    expect(sampleMoment({ ...post, id: 'custom', content: '你好' }, display)).toBe('你好');
    expect(sampleMoment({ ...post, content: '不错' }, display)).toBe('不错');
  });

  it('localizes a newly selected region without changing its stored value', () => {
    const user = { ...defaults.user, region: '阿根廷' };
    expect(profileText(user, 'en').region).toBe('Argentina');
    expect(regionText(user.region, 'zh-Hans')).toBe('阿根廷');
    expect(regionText('自定义地区', 'en')).toBe('自定义地区');
  });
});
