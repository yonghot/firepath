import market from '@/lib/data/marketplace-premiums.json';
import { ledgerNumber } from '@/lib/data/source-ledger';
import { ageRatio } from '@/lib/engine/age-rating';
import { HEALTHCARE_EXAMPLE, calculateHealthcareBridge, examplePremium } from '@/lib/engine/healthcare-bridge';

export const SCENARIO_AGES = [45, 50, 55, 60, 64] as const;
export const PRICE_AGE = 40;
export const PRICE_STATES = market.states.length;

export interface BridgeScenario {
  retirementAge: number;
  firstYear: number;
  bridgeYears: number;
  lastYear: number;
  total: number;
}

/** The example plan bought at another retirement age, priced along the federal age curve. */
export function bridgeScenario(retirementAge: number): BridgeScenario {
  const { annualGrowthRate } = HEALTHCARE_EXAMPLE;
  const firstYear = examplePremium(retirementAge);
  const computed = calculateHealthcareBridge({ currentAge: retirementAge, retirementAge, annualPremium: firstYear, annualGrowthRate, priceByAge: true });
  if (!computed.ok) throw new Error(`healthcare scenario ${retirementAge} is invalid`);
  const { bridgeYears, lastYearPremium, totalEstimatedCost } = computed.result;
  return { retirementAge, firstYear: Math.round(firstYear), bridgeYears, lastYear: lastYearPremium, total: totalEstimatedCost };
}

export const bridgeScenarios = (): BridgeScenario[] => SCENARIO_AGES.map(bridgeScenario);

export interface PremiumRow {
  age: number;
  bronze: number;
  benchmark: number;
}

/** The 2027 monthly averages for a 40-year-old, moved to each age on the federal age curve. */
export const premiumRows = (): PremiumRow[] =>
  [PRICE_AGE, ...SCENARIO_AGES].map((age) => {
    const at = (id: string) => Math.round((ledgerNumber(id) * ageRatio(age)) / ageRatio(PRICE_AGE));
    return { age, bronze: at('cms-2027-bronze-premium'), benchmark: at('cms-2027-benchmark-premium') };
  });

const yearly = (monthly: number) => Math.round((monthly * 12) / 100) * 100;

/** Yearly averages of the lowest-cost bronze plan, from the age-50 and age-60 prices in the file. */
export const statePremiumRows = () => market.states.map(({ state, bronze50, bronze60 }) => ({ state, at50: yearly(bronze50), at60: yearly(bronze60) }));

const HOUSEHOLDS = [1, 2, 3, 4] as const;
export const CREDIT_LIMIT_PCT = 400;

export interface IncomeRow {
  people: number;
  povertyLine: number;
  medicaidLine: number;
  creditLimit: number;
}

export const incomeRows = (): IncomeRow[] =>
  HOUSEHOLDS.map((people) => {
    const povertyLine = ledgerNumber(`hhs-2026-poverty-line-${people}`);
    const share = (pct: number) => Math.round((povertyLine * pct) / 100);
    return { people, povertyLine, medicaidLine: share(ledgerNumber('healthcare-gov-medicaid-138')), creditLimit: share(CREDIT_LIMIT_PCT) };
  });

export const WORK_LOOKBACK = 'New applicants who are not exempt must have met it in the month before they apply (a state can ask for up to three months in a row).';

export const hsaSpousesSentence = (catchUp: string): string =>
  `A married couple with family coverage shares one family limit, and each spouse 55 or older can add their own extra ${catchUp}, into their own HSA.`;
