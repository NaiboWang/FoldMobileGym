import { describe, expect, it } from 'vitest';
import { orderXForYou } from '../apps/X/utils/postOrdering';
import { buildXEntityIndex } from '../apps/X/utils/entityIndex';
import posts from '../apps/X/data/posts.json';
import replies from '../apps/X/data/replies.json';

const home = posts.slice(0, 200);
const index = buildXEntityIndex(home, replies, {});
const withReplies = new Set(index.parents.values());
const hasReplies = (post: { id: string }) => withReplies.has(post.id);

describe('X For You comment availability', () => {
  it.each(['zh-Hans', 'en'] as const)('puts every readable thread first in %s', locale => {
    const before = [...home];
    const ordered = orderXForYou(home, locale, 'me', withReplies);
    const commented = before.filter(hasReplies);
    const empty = before.filter(post => !hasReplies(post));
    expect(commented.some(post => post.stats.comments === 0)).toBe(true);
    expect(empty.some(post => post.stats.comments > 0)).toBe(true);
    expect(ordered.slice(0, commented.length).every(hasReplies)).toBe(true);
    expect(ordered.slice(commented.length)).toEqual(empty);
    expect(new Set(ordered)).toEqual(new Set(before));
    expect(home).toEqual(before);

    if (locale === 'en') {
      const picks = ordered.slice(0, 6);
      for (const post of picks) {
        expect(post.content).toMatch(/[a-z]{4}/i);
        expect(post.content).not.toMatch(/\p{Script=Han}/u);
      }
      expect(ordered.slice(6, commented.length)).toEqual(commented.filter(post => !picks.includes(post)));
    } else {
      expect(ordered.slice(0, commented.length)).toEqual(commented);
    }
  });

  it('uses the original thread for reposts and respects local replies and deletions', () => {
    const [old, fresh] = home;
    const repost = { ...fresh, authorId: 'me', id: 'repost', retweetedPostId: fresh.id };
    const reply = { ...fresh, id: 'reply', threadId: fresh.id };
    const input = [old, fresh, repost];
    const data = buildXEntityIndex(input, { [old.id]: [{ ...old, id: 'removed' }] }, { removed: null, reply });
    expect(orderXForYou(input, 'en', 'me', new Set(data.parents.values()))).toEqual([repost, fresh, old]);
  });

  it('keeps my posts first within a group and does not reinsert missing posts', () => {
    const mine = [{ id: 'retweet_a', authorId: 'me' }, { id: 'new', authorId: 'me' }];
    const input = [...mine, ...home.filter(post => post.id !== 'p5')];
    const ordered = orderXForYou(input, 'en', 'me', new Set());
    expect(ordered.slice(0, 2)).toEqual(mine);
    expect(ordered).toHaveLength(input.length);
    expect(ordered.some(post => post.id === 'p5')).toBe(false);
    expect(orderXForYou([], 'en', 'me', new Set())).toEqual([]);
  });
});
