import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT, FIRE_MULTIPLIERS } from '@/constants/fire-defaults';
import { FIRE_LABELS, FIRE_TYPES } from '@/constants/fire-colors';
import { getPageLastModified } from '@/lib/content-pages';
import { coastSeedGrid, regularReachGrid, swrTargetTable, type CoastSeedGrid, type RegularReachGrid, type SwrTargetRow } from '@/lib/seo/scenario-tables';
import type { FIREType } from '@/types/fire.types';

export interface StatisticsFireTypeRow {
  type: FIREType;
  label: string;
  multiplier: number | 'discounted seed';
  targetAmount: number;
  /** Coast FIRE's amount is the seed needed today, not a full target. */
  targetMeaning: string;
}

/** What the /fire-statistics tables, /data.json and /data.csv share. */
export interface FireStatisticsDataset {
  lastUpdated: string;
  fireTypes: StatisticsFireTypeRow[];
  swrTargets: SwrTargetRow[];
  coastSeedGrid: CoastSeedGrid;
  regularReachGrid: RegularReachGrid;
}

export function targetMeaning(type: FIREType): string {
  return type === 'coast' ? 'Seed needed today (the Regular FIRE target discounted to today)' : 'Target amount';
}

export function buildFireStatisticsDataset(): FireStatisticsDataset {
  const { results } = calculateFIRE(DEFAULT_INPUT);
  return {
    lastUpdated: getPageLastModified('/fire-statistics'),
    fireTypes: FIRE_TYPES.map((type) => ({
      type,
      label: FIRE_LABELS[type],
      multiplier: type === 'coast' ? 'discounted seed' : FIRE_MULTIPLIERS[type],
      targetAmount: results[type].targetAmount,
      targetMeaning: targetMeaning(type),
    })),
    swrTargets: swrTargetTable(),
    coastSeedGrid: coastSeedGrid(),
    regularReachGrid: regularReachGrid(),
  };
}
