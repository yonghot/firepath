import { describe, expect, it } from 'vitest';
import type { Metadata } from 'next';
import { PAGE_LOADERS, preloadPages } from './helpers/render-pages';

type PageModule = { metadata?: Metadata; generateMetadata?: () => Promise<Metadata> | Metadata };

await preloadPages();

const FIRE_WORDS = ['Lean', 'Regular', 'Fat', 'Coast', 'Barista'];

function titleOf(value: unknown): string {
  if (typeof value === 'string') return value;
  const t = value as { absolute?: string; default?: string } | undefined;
  return t?.absolute ?? t?.default ?? '';
}

async function metadataOf(path: string): Promise<Metadata> {
  const mod = (await PAGE_LOADERS[path]()) as unknown as PageModule;
  if (mod.generateMetadata) return mod.generateMetadata();
  if (mod.metadata) return mod.metadata;
  throw new Error(`${path} exports no metadata`);
}

const isIndexable = (md: Metadata) => (md.robots as { index?: boolean } | undefined)?.index !== false;

describe('F3/F4/X-W6: social titles and descriptions equal the page title and description', () => {
  for (const path of Object.keys(PAGE_LOADERS)) {
    it(`${path}`, async () => {
      const md = await metadataOf(path);
      if (!isIndexable(md)) return;
      const og = md.openGraph as { title?: unknown; description?: string } | undefined;
      const tw = md.twitter as { title?: unknown; description?: string } | undefined;
      expect(titleOf(og?.title), 'og:title').toBe(titleOf(md.title));
      expect(og?.description, 'og:description').toBe(md.description);
      expect(titleOf(tw?.title), 'twitter:title').toBe(titleOf(md.title));
      expect(tw?.description, 'twitter:description').toBe(md.description);
    });
  }

  it('any title that lists FIRE types lists all five', async () => {
    for (const path of Object.keys(PAGE_LOADERS)) {
      const title = titleOf((await metadataOf(path)).title);
      const named = FIRE_WORDS.filter((w) => title.includes(w));
      if (named.length >= 2) expect(named, `${path}: ${title}`).toEqual(FIRE_WORDS);
    }
  });
});
