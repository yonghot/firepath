import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '../../middleware';

const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const INSPECTION = 'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)';
const GOOGLE_OTHER = 'Mozilla/5.0 (compatible; GoogleOther)';
const BINGBOT = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MEDIAPARTNERS = 'Mozilla/5.0 (compatible; Mediapartners-Google/2.1; +http://www.google.com/bot.html)';
const ADSBOT = 'AdsBot-Google (+http://www.google.com/adsbot.html)';
const ADSBOT_WITH_GOOGLEBOT_TOKEN = 'Mozilla/5.0 (compatible; AdsBot-Google; Googlebot/2.1)';

const req = (ua: string | null, path = '/guide?q=secret') =>
  new NextRequest(`https://gofirepath.com${path}`, { headers: ua ? { 'user-agent': ua, cookie: 'a=b' } : {} });

const lines = (log: { mock: { calls: unknown[][] } }, prefix: string) =>
  log.mock.calls.map((c) => String(c[0])).filter((l) => l.startsWith(prefix));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('K35-b search crawl log', () => {
  it('logs one line per Google search crawler with ua google, path only', async () => {
    vi.stubEnv('VERCEL_DEPLOYMENT_ID', 'dpl_test');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await middleware(req(GOOGLEBOT));
    await middleware(req(INSPECTION, '/about'));
    await middleware(req(GOOGLE_OTHER, '/'));
    expect(log.mock.calls.map((c) => c[0])).toEqual([
      'search-crawl {"p":"/guide","d":"dpl_test","ua":"google"}',
      'search-crawl {"p":"/about","d":"dpl_test","ua":"google"}',
      'search-crawl {"p":"/","d":"dpl_test","ua":"google"}',
    ]);
  });

  it('logs bingbot with ua bing and null when the deployment id is absent', async () => {
    vi.stubEnv('VERCEL_DEPLOYMENT_ID', undefined);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await middleware(req(BINGBOT));
    expect(log.mock.calls.map((c) => c[0])).toEqual(['search-crawl {"p":"/guide","d":null,"ua":"bing"}']);
  });

  it('logs nothing for a browser or a missing user agent', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await middleware(req(BROWSER));
    await middleware(req(null));
    expect(lines(log, 'search-crawl')).toHaveLength(0);
    expect(lines(log, 'adsense-crawl')).toHaveLength(0);
  });

  it('AdSense crawlers log only adsense-crawl, even with a Googlebot token in the string', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await middleware(req(MEDIAPARTNERS));
    await middleware(req(ADSBOT));
    await middleware(req(ADSBOT_WITH_GOOGLEBOT_TOKEN));
    expect(lines(log, 'adsense-crawl')).toHaveLength(3);
    expect(lines(log, 'search-crawl')).toHaveLength(0);
  });

  it('the response is the same as for a browser', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const plain = await middleware(req(BROWSER));
    const crawler = await middleware(req(GOOGLEBOT));
    expect(crawler.status).toBe(plain.status);
    expect([...crawler.headers.keys()].sort()).toEqual([...plain.headers.keys()].sort());
    expect(crawler.cookies.get('visitor_country')?.value).toBe(plain.cookies.get('visitor_country')?.value);
  });
});
