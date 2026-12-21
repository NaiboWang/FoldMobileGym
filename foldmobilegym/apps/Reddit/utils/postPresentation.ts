import type { RedditPost } from '../types';
import { samplePostText } from '../res/samples.en';

/** Preserve source values for edits, navigation and sharing. Do not substitute unrelated photos. */
export function postPresentation(post: RedditPost, display: (text: string) => string) {
  const title = samplePostText(post.id, 'title', post.title, display);
  const content = samplePostText(post.id, 'content', post.content ?? '', display);
  const gallery = post.images?.filter(src => src.trim());
  const images = gallery?.length ? gallery : post.image?.trim() ? [post.image] : [];
  return { title, content, images, removed: !title.trim() && !content.trim() && !images.length };
}
