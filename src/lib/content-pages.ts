import { CONDITIONS_RELEASE, DEPLOY_DAY, REDESIGN_RELEASE } from '@/lib/data/deploy-day';
import { GUIDE_PAGES } from '@/lib/guide-pages';
import { backtestDescription } from '@/lib/data/swr-backtest';
import { newestUpdateDate } from '@/lib/data/updates';

export { GUIDE_PAGES };

export interface ContentPage {
  path: string;
  canonicalPath: string;
  title: string;
  description: string;
  kind: 'core' | 'hub' | 'spoke';
  /** The body is a Supabase row, so the URL is a 404 wherever that row is missing. Never list or link such a page. */
  requiresDbContent?: boolean;
  /** Day the page's content last changed, never the build day (K3). */
  lastModified?: string;
}

const page = (path: string, kind: ContentPage['kind'], title: string, description: string, lastModified: string): ContentPage => ({
  path,
  canonicalPath: path,
  title,
  description,
  kind,
  lastModified,
});

export const CORE_PAGES: ContentPage[] = [
  page('/', 'core', 'FIRE Calculator', 'Compare all 5 FIRE types on one interactive timeline.', CONDITIONS_RELEASE),
  page(
    '/guide',
    'hub',
    'FIRE Guides',
    'Short answers on FIRE types, the 4% rule, early 401(k) access, 2027 limits and health insurance, each with its guide.',
    CONDITIONS_RELEASE,
  ),
  page('/fire-types', 'hub', 'FIRE Types Explained', 'Formulas and worked examples for all 5 FIRE types.', CONDITIONS_RELEASE),
  page(
    '/healthcare-bridge',
    'spoke',
    'Healthcare Bridge Estimator',
    'What health insurance costs from early retirement to Medicare, with 2027 income lines, Medicaid rules and sign-up dates.',
    CONDITIONS_RELEASE,
  ),
  page(
    '/fire-statistics',
    'spoke',
    'FIRE Target Scenarios',
    'FIRE targets at nine withdrawal rates and Coast FIRE amounts by years to retirement, with files to download (calculated scenarios, not survey data).',
    REDESIGN_RELEASE,
  ),
  page(
    '/fire-guide',
    'spoke',
    'The Complete FIRE Guide',
    'How long 4% has lasted, using a 401(k) before 59½, 2027 contribution limits and Social Security, with cited sources.',
    CONDITIONS_RELEASE,
  ),
  page(
    '/poverty-guidelines-2027',
    'spoke',
    '2027 Federal Poverty Guidelines',
    'When the 2027 figures are due, our estimate until then, and the income lines already set for 2027 health plans.',
    DEPLOY_DAY,
  ),
  page('/safe-withdrawal-rate-backtest', 'spoke', 'Safe Withdrawal Rate Backtest', backtestDescription(), CONDITIONS_RELEASE),
  page(
    '/methodology',
    'core',
    'How We Calculate',
    'The target, Coast seed, projection and healthcare bridge formulas, with the sources and source checks for the default inputs.',
    DEPLOY_DAY,
  ),
  page('/updates', 'hub', 'FIREPath Updates', 'Dated list of changes to FIREPath pages, data and sources, with an Atom feed.', newestUpdateDate()),
  page('/about', 'core', 'About FIREPath', 'Who built FIREPath and where the data comes from.', REDESIGN_RELEASE),
];

export const ALL_CONTENT_PAGES: ContentPage[] = [...CORE_PAGES, ...GUIDE_PAGES];

export const getIndexablePages = (): ContentPage[] => ALL_CONTENT_PAGES.filter((p) => !p.requiresDbContent);

export function getPageLastModified(path: string): string {
  const date = ALL_CONTENT_PAGES.find((p) => p.canonicalPath === path)?.lastModified;
  if (!date) throw new Error(`No lastModified registered in content-pages.ts for ${path}`);
  return date;
}
