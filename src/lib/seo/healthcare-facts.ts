import { ledgerNumber } from '@/lib/data/source-ledger';
import { ageRatio } from '@/lib/engine/age-rating';
import { HEALTHCARE_EXAMPLE, calculateHealthcareBridge } from '@/lib/engine/healthcare-bridge';

export const SCENARIO_AGES = [45, 50, 55, 60, 64] as const;
export const SURVEY_AGE = 40;

export interface BridgeScenario {
  retirementAge: number;
  firstYear: number;
  bridgeYears: number;
  lastYear: number;
  total: number;
}

/** The example plan bought at another retirement age, priced along the federal age curve. */
export function bridgeScenario(retirementAge: number): BridgeScenario {
  const { currentAge, annualPremium, annualGrowthRate } = HEALTHCARE_EXAMPLE;
  const firstYear = (annualPremium * ageRatio(retirementAge)) / ageRatio(HEALTHCARE_EXAMPLE.retirementAge);
  const computed = calculateHealthcareBridge({ currentAge, retirementAge, annualPremium: firstYear, annualGrowthRate, priceByAge: true });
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

/** KFF's 2027 monthly averages for a 40-year-old, moved to each age on the federal age curve. */
export const premiumRows = (): PremiumRow[] =>
  [SURVEY_AGE, ...SCENARIO_AGES].map((age) => {
    const at = (id: string) => Math.round((ledgerNumber(id) * ageRatio(age)) / ageRatio(SURVEY_AGE));
    return { age, bronze: at('kff-2027-bronze-premium'), benchmark: at('kff-2027-benchmark-premium') };
  });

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
