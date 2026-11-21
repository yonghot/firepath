import { updatesFeed } from '@/lib/data/updates-feed';

export const dynamic = 'force-static';

export function GET(): Response {
  return new Response(updatesFeed(), {
    headers: { 'content-type': 'application/atom+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}
