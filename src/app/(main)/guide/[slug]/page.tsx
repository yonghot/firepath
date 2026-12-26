import { notFound } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createGuideService, GuideService } from '@/lib/services/guide.service';
import { ButtonLink } from '@/components/common/button-link';
import type { Metadata } from 'next';
import { resolveAdSlot } from '@/lib/ad-slots';
import { AdSlot } from '@/components/common/ad-slot';
import { getPremiumStatus } from '@/lib/subscription/premium';
import { safeJsonLd } from '@/lib/utils/json-ld';
import { publisherJsonLd } from '@/components/common/json-ld';
import { buildMeta } from '@/lib/seo';
import { GUIDE_PAGES } from '@/lib/content-pages';
import { PageHeader } from '@/components/common/page-header';
import { RelatedGuides } from './related-guides';

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const supabase = await createClient();
    const guides = await createGuideService(supabase).listAll();
    return guides.map((g) => ({ slug: g.slug }));
  } catch {
    // Supabase unavailable at build time — fall back to dynamic rendering
    return [];
  }
}

// A database guide whose slug is not in GUIDE_PAGES stays noindex, so a new row cannot add an indexed page.
function isQualityGatedSlug(slug: string): boolean {
  return GUIDE_PAGES.some((p) => p.canonicalPath === `/guide/${slug}`);
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isSupabaseConfigured()) return { title: 'Guide Not Found' };

  const supabase = await createClient();
  let guide: Awaited<ReturnType<GuideService['getBySlug']>> = null;
  try {
    guide = await createGuideService(supabase).getBySlug(slug);
  } catch {
    // DB unreachable — fall through to the not-found metadata.
  }

  if (!guide) return { title: 'Guide Not Found' };

  const gated = isQualityGatedSlug(slug);

  return buildMeta({
    title: guide.title,
    description: guide.description,
    path: `/guide/${slug}`,
    ogType: 'article',
    robots: gated ? { index: true, follow: true } : { index: false, follow: true },
  });
}

// Sanitize text to prevent XSS
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Only allow safe URL protocols for rendered links
const isSafeUrl = (url: string) =>
  /^https?:\/\//.test(url) || url.startsWith('/') || url.startsWith('#');

// Render inline markdown: **bold**, *italic*, [text](url)
function renderInline(text: string): string {
  let s = esc(text);
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
  s = s.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, label: string, url: string) => {
      const decoded = url.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      if (!isSafeUrl(decoded)) return label;
      return `<a href="${url}" rel="noopener noreferrer">${label}</a>`;
    },
  );
  return s;
}

function renderGuideContent(content: string, title: string): string {
  const lines = content.split('\n');
  const first = lines.findIndex((line) => line.trim() !== '');
  // The page header prints the title, so a leading "# title" line would show it twice.
  if (lines[first]?.startsWith('# ') && lines[first].slice(2).trim() === title.trim()) lines.splice(first, 1);
  const result: string[] = [];
  let inList = false;

  for (const line of lines) {
    const isList = line.startsWith('- ');

    // Close list if previous was list and current is not
    if (inList && !isList) {
      result.push('</ul>');
      inList = false;
    }

    if (line.startsWith('### ')) {
      result.push(`<h3>${renderInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      result.push(`<h2>${renderInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      result.push(`<h2>${renderInline(line.slice(2))}</h2>`);
    } else if (isList) {
      if (!inList) {
        result.push('<ul>');
        inList = true;
      }
      result.push(`<li>${renderInline(line.slice(2))}</li>`);
    } else if (line.startsWith('| ')) {
      result.push(`<div class="text-sm">${esc(line)}</div>`);
    } else if (line.trim() === '') {
      // Empty line — prose handles spacing via margins
    } else {
      result.push(`<p>${renderInline(line)}</p>`);
    }
  }

  // Close trailing list
  if (inList) result.push('</ul>');

  return result.join('\n');
}

export default async function GuidePage({ params }: GuidePageProps) {
  const { slug } = await params;
  // Guard env BEFORE createClient() (which calls cookies()): when Supabase is
  // unconfigured, 404 instead of 500. Do NOT wrap createClient()/cookies() in
  // try/catch — that swallows Next's dynamic-rendering bailout. Only the DB query
  // is guarded. See docs/PROGRESS.md → "인시던트 로그" [2026-06-27].
  if (!isSupabaseConfigured()) notFound();

  const supabase = await createClient();
  let result: Awaited<ReturnType<GuideService['getWithRelated']>>;
  try {
    result = await createGuideService(supabase).getWithRelated(slug);
  } catch {
    notFound();
  }
  const { guide, related } = result;

  if (!guide) notFound();

  // Free tier sees ads on guide pages; premium subscribers see nothing.
  const { isPremium } = await getPremiumStatus();

  const htmlContent = renderGuideContent(guide.content, guide.title);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    author: publisherJsonLd(),
    publisher: publisherJsonLd(),
    ...(guide.created_at && { datePublished: guide.created_at }),
    ...(guide.updated_at && { dateModified: guide.updated_at }),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleJsonLd) }}
      />
      <PageHeader
        title={guide.title}
        crumbs={[
          { name: 'FIRE Guides', path: '/guide' },
          { name: guide.title, path: `/guide/${slug}` },
        ]}
        updated={guide.updated_at?.slice(0, 10)}
      >
        {guide.description && <p>{guide.description}</p>}
      </PageHeader>

      <article className="mt-10">
        <div
          data-visit-section="article"
          className="prose prose-neutral dark:prose-invert [&>:first-child]:mt-0"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />

        <section aria-labelledby="guide-calculator-heading" data-visit-section="open-calculator" className="mt-16 mb-24">
          <h2 id="guide-calculator-heading" className="text-2xl font-semibold">
            Try the FIRE Calculator
          </h2>
          <p className="mt-3 max-w-read">See your personalized {guide.fire_type} FIRE number instantly.</p>
          <ButtonLink href="/" className="mt-4">
            Open Calculator
          </ButtonLink>
        </section>

        {/* Ad (free tier only) — below the article content, never inline. */}
        {!isPremium && <AdSlot slot={resolveAdSlot('guide')} />}
      </article>

      <RelatedGuides guides={related} />
    </div>
  );
}
