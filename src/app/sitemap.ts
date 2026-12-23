import type { MetadataRoute } from 'next';
import { getListedContentPages, pageUrl } from '@/lib/indexable-pages';
import { isNoindexed } from '@/lib/noindex-paths';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const priorityByKind: Record<'core' | 'hub' | 'spoke', number> = {
    core: 0.6,
    hub: 0.8,
    spoke: 0.7,
  };

  const contentPages: MetadataRoute.Sitemap = getListedContentPages().map((page) => ({
    url: pageUrl(page.canonicalPath),
    ...(page.lastModified ? { lastModified: page.lastModified } : {}),
    changeFrequency: page.canonicalPath === '/' ? ('weekly' as const) : ('monthly' as const),
    priority: page.canonicalPath === '/' ? 1.0 : priorityByKind[page.kind],
  }));

  const utilityPages: MetadataRoute.Sitemap = [
    { path: '/premium', priority: 0.6 },
    { path: '/contact', priority: 0.5 },
    { path: '/embed-this', priority: 0.5 },
  ]
    .filter(({ path }) => !isNoindexed(path))
    .map(({ path, priority }) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: 'monthly' as const,
      priority,
    }));

  const allEntries = [...contentPages, ...utilityPages];

  // Build-time visibility (부속I T09 acceptance criteria: "count of
  // indexed-intent URLs logged in build output per site").
  console.log(`[sitemap] firepath: ${allEntries.length} indexable URLs`);

  return allEntries;
}
