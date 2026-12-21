import { describe, expect, it } from 'vitest';
import posts from '../apps/X/data/posts.json';
import replies from '../apps/X/data/replies.json';

describe('X post media fields', () => {
  it('keeps media-only posts visible and all fixture replies attached to a post', () => {
    const ids = new Set(posts.map(post => post.id));
    expect(posts.filter(post => !post.content.trim() && !post.image && !post.video).map(post => post.id)).toEqual([]);
    expect(Object.keys(replies).filter(id => !ids.has(id))).toEqual([]);
  });

  it('keeps still-image URLs out of the video field', () => {
    const imageUrlsInVideoField = posts.filter((post) => {
      if (!post.video) return false;
      const pathname = new URL(post.video).pathname.toLowerCase();
      return /\.(?:jpe?g|png|webp|gif)$/.test(pathname);
    });

    expect(imageUrlsInVideoField).toEqual([]);
  });

  it('retains the three OpenAI posts that had image URLs stored as videos', () => {
    const expected = new Map([
      ['p_2036855694906057079', 'https://pbs.twimg.com/media/HEReQ2KbYAMkZon.jpg'],
      ['p_2034315401438580953', 'https://pbs.twimg.com/media/HDtWbb9aUAAf5nL.jpg'],
      ['p_2029620623199326334', 'https://pbs.twimg.com/media/HCqrhVeaUAYk72Y.jpg'],
    ]);

    for (const post of posts.filter((candidate) => expected.has(candidate.id))) {
      expect(post.image).toBe(expected.get(post.id));
      expect(post.video).toBeUndefined();
      expected.delete(post.id);
    }

    expect(expected.size).toBe(0);
  });
});
