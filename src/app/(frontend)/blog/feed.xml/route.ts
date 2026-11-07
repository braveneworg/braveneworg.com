import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { buildRss } from '@/lib/seo/rss';

export async function GET() {
  try {
    const posts = await PostsRepository.list();

    return new Response(buildRss(posts), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
  } catch {
    return new Response('Feed unavailable', { status: 500 });
  }
}
