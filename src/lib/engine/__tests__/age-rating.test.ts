import { describe, expect, it } from 'vitest';
import { ageRatio } from '../age-rating';
import { HEALTHCARE_EXAMPLE, calculateHealthcareBridge } from '../healthcare-bridge';

/** "Default Premium Ratio" for ages 21 to 64 and older, read from the CMS table by script, not copied from the source file. */
const CMS = [
  1, 1, 1, 1, 1.004, 1.024, 1.048, 1.087, 1.119, 1.135, 1.159, 1.183, 1.198, 1.214, 1.222,
  1.23, 1.238, 1.246, 1.262, 1.278, 1.302, 1.325, 1.357, 1.397, 1.444, 1.5, 1.563, 1.635, 1.706, 1.786,
  1.865, 1.952, 2.04, 2.135, 2.23, 2.333, 2.437, 2.548, 2.603, 2.714, 2.81, 2.873, 2.952, 3,
];

describe('health insurance prices by age', () => {
  it('follow the CMS default age curve at every age from 21 to 64', () => {
    expect(CMS).toHaveLength(44);
    expect(CMS.map((_, i) => ageRatio(21 + i))).toEqual(CMS);
  });

  it('stay at the last value from 64 on, and use the age reached within a year', () => {
    expect([ageRatio(64), ageRatio(80), ageRatio(49.9)]).toEqual([3, 3, CMS[28]]);
  });

  it('the example total is the sum of the yearly premiums on that curve with the yearly increase', () => {
    const { retirementAge, annualPremium, annualGrowthRate } = HEALTHCARE_EXAMPLE;
    const years = CMS.slice(retirementAge - 21).map((ratio, i) => (annualPremium * ratio * (1 + annualGrowthRate) ** i) / CMS[retirementAge - 21]);
    const computed = calculateHealthcareBridge({ ...HEALTHCARE_EXAMPLE, priceByAge: true });
    expect(computed.ok && computed.result).toMatchObject({
      bridgeYears: 65 - retirementAge,
      totalEstimatedCost: Math.round(years.reduce((a, b) => a + b, 0)),
      lastYearPremium: Math.round(years[years.length - 1]),
    });
  });

  it('a retirement age between birthdays pays for the part of the last year before 65', () => {
    const flat = calculateHealthcareBridge({ currentAge: 60, retirementAge: 62.5, annualPremium: 10_000 });
    expect(flat.ok && [flat.result.bridgeYears, flat.result.totalEstimatedCost]).toEqual([2.5, 25_000]);
  });
});
