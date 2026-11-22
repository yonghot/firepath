import { buildFireStatisticsDataset, targetMeaning } from '@/lib/seo/statistics';
import { FIRE_TYPES } from '@/constants/fire-colors';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';

export const DATA_CSV_HEADER = [
  'retirement_age',
  'fire_type',
  'target_amount_usd',
  'amount_meaning',
  'table',
  'swr_pct',
  'years_to_retirement',
  'nominal_return_pct',
  'real_return_pct',
  'annual_expenses_usd',
  'savings_rate_pct',
  'reach_age',
  'last_updated',
] as const;

export const CSV_TABLES = {
  scenarios: 'retirement_age_scenarios',
  swr: 'target_by_swr',
  coastGrid: 'coast_seed_grid',
  reachGrid: 'regular_reach_age_grid',
} as const;

const REACH_MEANING = 'First age at which projected net worth reaches the Regular FIRE target (80+ = not reached through age 80; 80 = reached at age 80)';

function csvEscape(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildDataCsv(): string {
  const dataset = buildFireStatisticsDataset();
  const row = (fields: Partial<Record<(typeof DATA_CSV_HEADER)[number], string | number>>): string[] =>
    DATA_CSV_HEADER.map((key) => String(fields[key] ?? (key === 'last_updated' ? dataset.lastUpdated : '')));
  const rows: string[][] = [];

  for (const scenario of dataset.scenarios) {
    for (const type of FIRE_TYPES) {
      rows.push(
        row({
          retirement_age: scenario.retirementAge,
          fire_type: type,
          target_amount_usd: scenario.targets[type],
          amount_meaning: targetMeaning(type),
          table: CSV_TABLES.scenarios,
        }),
      );
    }
  }

  for (const swrRow of dataset.swrTargets) {
    for (const type of ['lean', 'regular', 'fat', 'barista'] as const) {
      rows.push(
        row({
          retirement_age: DEFAULT_INPUT.retirementAge,
          fire_type: type,
          target_amount_usd: swrRow.targets[type],
          amount_meaning: targetMeaning(type),
          table: CSV_TABLES.swr,
          swr_pct: (swrRow.swr * 100).toFixed(2),
        }),
      );
    }
  }

  const grid = dataset.coastSeedGrid;
  for (const gridRow of grid.rows) {
    grid.columns.forEach((column, i) => {
      rows.push(
        row({
          retirement_age: grid.retirementAge,
          fire_type: 'coast',
          target_amount_usd: gridRow.seeds[i],
          amount_meaning: targetMeaning('coast'),
          table: CSV_TABLES.coastGrid,
          years_to_retirement: gridRow.yearsToRetirement,
          nominal_return_pct: (column.nominalReturn * 100).toFixed(2),
          real_return_pct: (column.realReturn * 100).toFixed(4),
        }),
      );
    });
  }

  for (const reachRow of dataset.regularReachGrid.rows) {
    dataset.regularReachGrid.savingsRates.forEach((rate, i) => {
      rows.push(
        row({
          retirement_age: DEFAULT_INPUT.retirementAge,
          fire_type: 'regular',
          amount_meaning: REACH_MEANING,
          table: CSV_TABLES.reachGrid,
          annual_expenses_usd: reachRow.annualExpenses,
          savings_rate_pct: (rate * 100).toFixed(0),
          reach_age: reachRow.reachAges[i] ?? '80+',
        }),
      );
    });
  }

  const lines = [[...DATA_CSV_HEADER], ...rows].map((r) => r.map(csvEscape).join(','));
  const body = `${lines.join('\n')}\n`;

  return body;
}
