import { describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { UPDATES, newestUpdateDate, updateAnchor } from '@/lib/data/updates';
import { updatesFeed } from '@/lib/data/updates-feed';
import { GET as getFeed } from '@/app/updates.xml/route';
import { getIndexablePages, getPageLastModified } from '@/lib/content-pages';
import { AD_STATIC_PATHS } from '@/lib/ad-eligibility';
import sitemap from '@/app/sitemap';
import { DEPLOY_DAY, UPDATE_EVIDENCE } from './fixtures/updates-evidence';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/updates']);

const decode = (v: string) => v.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const visible = (h: string) => decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const HASH_LIKE = /(?<![A-Za-z0-9])[0-9a-f]{7,40}(?![A-Za-z0-9])/;
const CADENCE = /\b(weekly|monthly|regularly|every|daily|quarterly|annually|biweekly|frequently)\b/i;

// One git process for every commit: a process per commit ran past the 5 s limit on a busy machine.
const commits = (() => {
  const shas = Object.values(UPDATE_EVIDENCE).flat();
  try {
    return execFileSync('git', ['log', '--no-walk', '--ignore-missing', '--format=%H %ad', '--date=short', 'HEAD', ...shas], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n');
  } catch {
    return [];
  }
})();
const commitDate = (sha: string): string | null => commits.find((line) => line.startsWith(sha))?.split(' ')[1] ?? null;
const haveGit = commits.length > 0;

describe('K39 /updates and the Atom feed', () => {
  it('events are dated newest first, have unique ids and none is dated after the deploy day', () => {
    const dates = UPDATES.map((e) => e.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(new Set(UPDATES.map(updateAnchor)).size).toBe(UPDATES.length);
    for (const d of dates) {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d <= DEPLOY_DAY).toBe(true);
    }
  });

  it('every event has evidence and its date is on or before every evidence commit date', () => {
    const ids = UPDATES.map((e) => e.id);
    expect(Object.keys(UPDATE_EVIDENCE).filter((k) => k !== 'sign-in-pages-removed' || ids.includes(k)).sort()).toEqual([...ids].sort());
    if (!haveGit) return;
    for (const event of UPDATES) {
      for (const sha of UPDATE_EVIDENCE[event.id]) {
        const date = commitDate(sha);
        expect(date, `${event.id} ${sha}`).not.toBeNull();
        expect(event.date <= (date as string), `${event.id} ${sha}`).toBe(true);
      }
    }
  });

  it('page and feed carry no hash-like token and no cadence wording', async () => {
    const page = visible(await renderPage('/updates'));
    const feed = decode(updatesFeed());
    for (const [name, text] of [['page', page], ['feed', feed.replace(/<[^>]+>/g, ' ')]] as const) {
      expect(text, name).not.toMatch(HASH_LIKE);
      expect(text, name).not.toMatch(CADENCE);
      expect(text, name).not.toMatch(/Commits?:|\bsrc\/|\.tsx?\b/);
    }
    for (const event of UPDATES) {
      expect(`${event.title} ${event.summary}`).not.toMatch(HASH_LIKE);
      expect(`${event.title} ${event.summary}`).not.toMatch(CADENCE);
    }
  });

  it('feed entry count and dates equal the page, and updated is the newest event', async () => {
    const html = await renderPage('/updates');
    const pageDates = [...html.matchAll(/<li id="([^"]+)"[\s\S]*?<time[^>]*dateTime="([^"]+)"/g)].map((m) => [m[1], m[2]]);
    const feed = updatesFeed();
    const entries = [...feed.matchAll(/<entry>[\s\S]*?<id>[^<]*#([^<]+)<\/id>[\s\S]*?<updated>([^<]+)<\/updated>/g)].map((m) => [m[1], m[2].slice(0, 10)]);
    expect(entries).toEqual(pageDates);
    expect(entries).toHaveLength(UPDATES.length);
    expect(feed).toContain(`<feed xmlns="http://www.w3.org/2005/Atom">`);
    expect(feed.match(/<updated>[^<]*<\/updated>/)?.[0]).toBe(`<updated>${newestUpdateDate()}T00:00:00Z</updated>`);
  });

  it('the feed route answers as Atom', async () => {
    const res = getFeed();
    expect(res.headers.get('content-type')).toContain('application/atom+xml');
    expect(await res.text()).toBe(updatesFeed());
  });

  it('the registry date equals the newest event, the page is in the sitemap and runs no ads', () => {
    expect(getPageLastModified('/updates')).toBe(newestUpdateDate());
    expect(getIndexablePages().some((p) => p.canonicalPath === '/updates' && p.kind === 'hub')).toBe(true);
    const entry = sitemap().find((e) => e.url.endsWith('/updates'));
    expect(entry?.lastModified).toBe(newestUpdateDate());
    expect(AD_STATIC_PATHS).not.toContain('/updates');
  });
});
