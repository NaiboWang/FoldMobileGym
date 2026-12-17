import defaults from '../data/defaults.json';
import { samplesEn } from './samples.en';
import type { ContactItem, NearbyPerson } from '../types';
import type { Locale } from '@/os/locale';

type Profile = Pick<ContactItem, 'wxid' | 'name' | 'signature' | 'region' | 'source' | 'addedTime'>
  & Partial<Pick<NearbyPerson, 'distance'>>;

const originals = new Map<string, Profile>(
  [defaults.user, ...defaults.contacts, ...defaults.nearbyPeople].map(profile => [profile.wxid, profile])
);

const regionsEn = new Map([
  ['中国大陆 北京', 'Beijing, Mainland China'],
  ['中国大陆', 'Mainland China'],
  ['中国香港', 'Hong Kong, China'],
  ['中国澳门', 'Macao, China'],
  ['中国台湾', 'Taiwan, China'],
  ['阿尔巴尼亚', 'Albania'],
  ['阿尔及利亚', 'Algeria'],
  ['阿富汗', 'Afghanistan'],
  ['阿根廷', 'Argentina'],
  ['阿联酋', 'United Arab Emirates'],
  ['阿鲁巴', 'Aruba'],
  ['阿曼', 'Oman'],
  ['马达加斯加', 'Madagascar'],
  ['中国 杭州', 'Hangzhou, China'],
  ['中国上海', 'Shanghai, China'],
  ['中国 上海', 'Shanghai, China'],
  ['中国 北京', 'Beijing, China'],
  ['中国 广州', 'Guangzhou, China'],
  ['中国 深圳', 'Shenzhen, China'],
  ['中国 成都', 'Chengdu, China'],
  ['中国 西安', "Xi’an, China"],
  ['中国 武汉', 'Wuhan, China'],
  ['北京市', 'Beijing'],
  ['北京市朝阳区', 'Chaoyang, Beijing'],
  ['北京市海淀区', 'Haidian, Beijing'],
  ['北京市西城区', 'Xicheng, Beijing'],
]);

const profileEn = new Map([
  ['这是我的签名', 'This is my status.'],
  ['学习使人快乐', 'Learning makes me happy'],
  ['海内存知己', 'True friends are never far apart'],
  ['平凡的世界', 'An Ordinary World'],
  ['花开富贵', 'May prosperity bloom'],
  ['仰望星空', 'Gazing at the stars'],
  ['静以修身', 'Find strength in stillness'],
  ['志存高远', 'Aim high'],
  ['敏而好学', 'Quick to learn and eager to study'],
  ['勇往直前', 'Keep moving forward'],
  ['对方通过扫一扫添加', 'Added you by scanning your QR code'],
  ['2025年12月', 'December 2025'],
  ['懂得珍惜才配拥有', 'Cherish What You Have'],
  ['许你一世温柔', 'A Lifetime of Kindness'],
  ['原原', 'Yuanyuan'],
  ['阿海', 'Ah Hai'],
  ['锅锅', 'Guoguo'],
  ['风轻云淡', 'Gentle Breeze'],
  ['张二封18818889999', 'Zhang Erfeng 18818889999'],
  ['王晓华', 'Wang Xiaohua'],
  ['浊酒', 'Rustic Wine'],
  ['随缘', 'Go with the Flow'],
  ['我以为爱情可以填满人生遗憾', 'I thought love could make up for all my regrets.'],
  ['你把哥哄高兴了，你想要的...', 'Make me smile and whatever you want...'],
  ['电话 18818889999', 'Phone 18818889999'],
  ['敬胜怠，义胜欲；知其雄，守其雌；为天下溪，为天下式', 'Let diligence overcome laziness and integrity overcome desire. Know strength, stay gentle, and lead by example.'],
  ['我会笑的大方 也会走的坦荡', 'I’ll smile freely and walk away with my head held high.'],
]);

export function regionText(region: string, locale: Locale) {
  return locale === 'en' ? regionsEn.get(region) ?? region : region;
}

export function profileText(profile: Profile, locale: Locale) {
  // Match both the account and the field so a custom name matching another sample stays intact.
  const original = originals.get(profile.wxid);
  function field(key: 'name' | 'signature' | 'source' | 'addedTime' | 'distance') {
    const value = profile[key] ?? '';
    if (locale !== 'en' || value !== original?.[key]) return value;
    if (key === 'distance') return value.replace(/^(\d+)米以内$/, 'Within $1 m');
    return profileEn.get(value) ?? samplesEn.get(value) ?? value;
  }

  return {
    name: field('name'),
    signature: field('signature'),
    region: regionText(profile.region ?? '', locale),
    source: field('source'),
    addedTime: field('addedTime'),
    distance: field('distance'),
  };
}
