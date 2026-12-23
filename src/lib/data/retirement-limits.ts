import { ledgerNumber } from '@/lib/data/source-ledger';

export interface SsaLimits {
  colaPercent: number;
  taxableWageBase: number;
  publishedOn: string;
  colaSourceUrl: string;
  wageBaseSourceUrl: string;
}

export interface IrsLimits {
  noticeNumber: string;
  pressRelease: string;
  announcedOn: string;
  sourceUrl: string;
  noticeUrl: string;
  deferralLimit: number;
  iraLimit: number;
  catchUp50: number;
  superCatchUp6063: number;
  iraCatchUp50: number;
}

export interface HsaLimits {
  year: number;
  revProc: string;
  selfOnly: number;
  family: number;
  catchUp55: number;
  sourceUrl: string;
}

export interface PublishedYear<T> {
  year: number;
  status: 'published';
  data: T;
}

export interface UnpublishedYear {
  year: number;
  status: 'unpublished';
  data: null;
}

export interface AgencyState<T> {
  current: PublishedYear<T>;
  next: UnpublishedYear;
}

export interface RetirementLimitsState {
  ssa: AgencyState<SsaLimits>;
  irs: AgencyState<IrsLimits>;
}

const SSA_PUBLISHED: Record<number, SsaLimits> = {
  2026: {
    colaPercent: ledgerNumber('ssa-2026-cola'),
    taxableWageBase: ledgerNumber('ssa-2026-wage-base'),
    publishedOn: '2025-11-03',
    colaSourceUrl:
      'https://www.federalregister.gov/documents/2025/11/03/2025-19763/cost-of-living-increase-and-other-determinations-for-2026',
    wageBaseSourceUrl:
      'https://www.federalregister.gov/documents/2025/11/03/2025-19763/cost-of-living-increase-and-other-determinations-for-2026',
  },
  2027: {
    colaPercent: ledgerNumber('ssa-2027-cola'),
    taxableWageBase: ledgerNumber('ssa-2027-wage-base'),
    publishedOn: '2026-10-26',
    colaSourceUrl:
      'https://www.federalregister.gov/documents/2026/10/26/2026-21796/cost-of-living-increase-and-other-determinations-for-2027',
    wageBaseSourceUrl:
      'https://www.federalregister.gov/documents/2026/10/26/2026-21796/cost-of-living-increase-and-other-determinations-for-2027',
  },
};

const IRS_PUBLISHED: Record<number, IrsLimits> = {
  2026: {
    noticeNumber: 'Notice 2025-67',
    pressRelease: 'IR-2025-111',
    announcedOn: '2025-11-13',
    sourceUrl: 'https://www.irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500',
    noticeUrl: 'https://www.irs.gov/pub/irs-drop/n-25-67.pdf',
    deferralLimit: ledgerNumber('irs-2026-401k-deferral-limit'),
    iraLimit: ledgerNumber('irs-2026-ira-limit'),
    catchUp50: ledgerNumber('irs-2026-401k-catch-up-limit'),
    superCatchUp6063: ledgerNumber('irs-2026-401k-super-catch-up-limit'),
    iraCatchUp50: ledgerNumber('irs-2026-ira-catch-up-limit'),
  },
  2027: {
    noticeNumber: 'Notice 2026-66',
    pressRelease: 'IR-2026-136',
    announcedOn: '2026-11-12',
    sourceUrl: 'https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500',
    noticeUrl: 'https://www.irs.gov/pub/irs-drop/n-26-66.pdf',
    deferralLimit: ledgerNumber('irs-2027-401k-deferral-limit'),
    iraLimit: ledgerNumber('irs-2027-ira-limit'),
    catchUp50: ledgerNumber('irs-2027-401k-catch-up-limit'),
    superCatchUp6063: ledgerNumber('irs-2027-401k-super-catch-up-limit'),
    iraCatchUp50: ledgerNumber('irs-2027-ira-catch-up-limit'),
  },
};

const HSA_PUBLISHED: Record<number, HsaLimits> = {
  2026: {
    year: 2026,
    revProc: 'Rev. Proc. 2025-19',
    selfOnly: ledgerNumber('irs-2026-hsa-self-only-limit'),
    family: ledgerNumber('irs-2026-hsa-family-limit'),
    catchUp55: ledgerNumber('usc-26-223-hsa-catch-up'),
    sourceUrl: 'https://www.irs.gov/irb/2025-21_IRB',
  },
  2027: {
    year: 2027,
    revProc: 'Rev. Proc. 2026-24',
    selfOnly: ledgerNumber('irs-2027-hsa-self-only-limit'),
    family: ledgerNumber('irs-2027-hsa-family-limit'),
    catchUp55: ledgerNumber('usc-26-223-hsa-catch-up'),
    sourceUrl: 'https://www.irs.gov/pub/irs-drop/rp-26-24.pdf',
  },
};

const latestYear = (published: Record<number, unknown>): number => Math.max(...Object.keys(published).map(Number));

function publishedYear<T>(published: Record<number, T>, year: number, what: string): T {
  const data = published[year];
  if (!data) throw new Error(`no published ${what} limits for ${year}`);
  return data;
}

export function getHsaLimits(year = latestYear(HSA_PUBLISHED)): HsaLimits {
  return publishedYear(HSA_PUBLISHED, year, 'HSA');
}

export function getIrsLimits(year = latestYear(IRS_PUBLISHED)): IrsLimits {
  return publishedYear(IRS_PUBLISHED, year, 'IRS');
}

function stateOf<T>(published: Record<number, T>): AgencyState<T> {
  const year = latestYear(published);
  return {
    current: { year, status: 'published', data: published[year] },
    next: { year: year + 1, status: 'unpublished', data: null },
  };
}

export function getRetirementLimitsState(): RetirementLimitsState {
  return { ssa: stateOf(SSA_PUBLISHED), irs: stateOf(IRS_PUBLISHED) };
}

const MONTHS = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

export function formatAnnouncedOn(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function formatDollars(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}
