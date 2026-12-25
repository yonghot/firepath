import type { FIREInput } from '@/types/fire.types';
import { DEFAULT_INPUT, SLIDER_CONFIGS } from '@/constants/fire-defaults';
import { MEDICARE_ELIGIBILITY_AGE } from '@/lib/engine/healthcare-bridge';

/** Build a quick lookup from FIREInput key → SliderConfig for bounds clamping */
const SLIDER_BOUNDS = Object.fromEntries(
  SLIDER_CONFIGS.map((c) => [c.key, { min: c.min, max: c.max }])
) as Record<keyof FIREInput, { min: number; max: number }>;

const KEY_MAP: Record<keyof FIREInput, string> = {
  currentAge: 'a',
  retirementAge: 'ra',
  annualIncome: 'i',
  currentNetWorth: 'nw',
  savingsRate: 'sr',
  annualExpenses: 'e',
  expectedReturn: 'r',
  inflation: 'inf',
  safeWithdrawalRate: 'swr',
};

const REVERSE_KEY_MAP = Object.fromEntries(
  Object.entries(KEY_MAP).map(([k, v]) => [v, k])
) as Record<string, keyof FIREInput>;

/** takeFromAddress() for a page that is still loading: it has to run before Google's ad code does. */
export const SCENARIO_OUT_OF_ADDRESS = `(function(l,h){if(/[#&](${Object.values(KEY_MAP).join('|')})=/.test(l.hash))h.replaceState({scenario:l.hash.slice(1)},"",l.pathname+l.search)})(location,history)`;

/** A link to this page with the scenario after the #, without the sharer's own query (utm_*, gclid, ?crew). */
export function shareUrl(input: FIREInput, { origin, pathname }: { origin: string; pathname: string } = window.location): string {
  const scenario = encodeState(input);
  return `${origin}${pathname}${scenario ? `#${scenario}` : ''}`;
}

export function encodeState(input: FIREInput): string {
  const params = new URLSearchParams();
  for (const [key, shortKey] of Object.entries(KEY_MAP)) {
    const value = input[key as keyof FIREInput];
    const defaultValue = DEFAULT_INPUT[key as keyof FIREInput];
    if (value !== defaultValue) {
      params.set(shortKey, String(value));
    }
  }
  return params.toString();
}

const HEALTHCARE_BRIDGE_PATH = '/healthcare-bridge';

/** An age the healthcare tool can open with: a real bridge before Medicare, inside the range the hash decoder accepts. */
export function canCarryBridgeAge(currentAge: number, age: number | null): age is number {
  if (age === null || age < currentAge || age >= MEDICARE_ELIGIBILITY_AGE) return false;
  const { min, max } = SLIDER_BOUNDS.retirementAge;
  return age >= min && age <= max;
}

/** The healthcare tool reads only the two ages from the hash, so nothing else leaves the calculator; without a usable age it opens on its own defaults. */
export function healthcareBridgeHref(currentAge: number, retireAge: number | null): string {
  if (!canCarryBridgeAge(currentAge, retireAge)) return HEALTHCARE_BRIDGE_PATH;
  const params = new URLSearchParams({
    [KEY_MAP.currentAge]: String(currentAge),
    [KEY_MAP.retirementAge]: String(retireAge),
  });
  return `${HEALTHCARE_BRIDGE_PATH}#${params.toString()}`;
}

export function decodeAges(hash: string): { currentAge: number; retirementAge: number } | null {
  const decoded = decodeState(hash);
  return decoded ? { currentAge: decoded.currentAge, retirementAge: decoded.retirementAge } : null;
}

export function decodeState(hash: string): FIREInput | null {
  if (!hash) return null;

  try {
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const input = { ...DEFAULT_INPUT };
    let hasAnyParam = false;

    for (const [shortKey, fullKey] of Object.entries(REVERSE_KEY_MAP)) {
      const value = params.get(shortKey);
      if (value !== null) {
        const num = Number(value);
        if (!isNaN(num)) {
          // Clamp to slider bounds to prevent catastrophic inputs (e.g. SWR=0 → Infinity)
          const bounds = SLIDER_BOUNDS[fullKey];
          if (bounds) {
            if (num < bounds.min || num > bounds.max) {
              // Out-of-range — skip and keep default rather than storing an unsafe value
              continue;
            }
          }
          input[fullKey] = num;
          hasAnyParam = true;
        }
      }
    }

    return hasAnyParam ? input : null;
  } catch {
    return null;
  }
}
