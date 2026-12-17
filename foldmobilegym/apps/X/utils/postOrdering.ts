import type { Locale } from '../../../os/locale';
import type { XPost } from '../types';
import { compareXPostsByRecencyDesc } from './formatTime';

// Promote existing English posts only within the visible For You window.
const englishPicks = new Set([
  'p_2011516617243386317', // Henrick Johansson
  'p_2010657498366366193', // Daisuke Motoki
  'p_2010723006729830905', // Medieval Times
  'p_2011122407013306875', // Gemini
  'p_2010764080097988998', // Lumo Labs
  'p_2011119912589430869', // GUNZ
]);

export function orderXForYou<T extends Pick<XPost, 'id' | 'authorId' | 'retweetedPostId'>>(
  posts: readonly T[], locale: Locale, myId: string, withReplies: ReadonlySet<string>,
): readonly T[] {
  // Reposts open the original thread. Displayed counts can be nonzero even if
  // no reply was included in the dataset, so use the detail page's parent IDs.
  const hasReplies = (post: T) => withReplies.has(post.retweetedPostId ?? post.id);
  const priority = (post: T) => {
    if (post.authorId === myId) return 0;
    return locale === 'en' && englishPicks.has(post.id) ? 1 : 2;
  };
  return [...posts].sort((a, b) =>
    Number(hasReplies(b)) - Number(hasReplies(a)) || priority(a) - priority(b));
}

export function orderXReplies<T extends XPost>(rows: readonly T[], method: 'relevant' | 'recent' | 'likes'): T[] {
  const result = [...rows];
  if (method === 'recent') result.sort(compareXPostsByRecencyDesc);
  else if (method === 'likes') result.sort((a, b) => b.stats.likes - a.stats.likes);
  return result;
}
export function orderXQuotes<T extends XPost>(rows: readonly T[], method: 'popular' | 'recent'): T[] {
  return [...rows].sort(method === 'recent' ? compareXPostsByRecencyDesc : (a, b) => b.stats.likes - a.stats.likes);
}
