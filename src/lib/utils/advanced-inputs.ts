import type { FIREInput } from '@/types/fire.types';
import { pointsText } from '@/lib/utils/format';

export function advancedSummary({ retirementAge, expectedReturn, inflation, safeWithdrawalRate }: FIREInput): string {
  return `retire by ${retirementAge}, ${pointsText(expectedReturn)}% return, ${pointsText(inflation)}% inflation, ${pointsText(safeWithdrawalRate)}% withdrawal rate`;
}
