import type { FIREInput } from '@/types/fire.types';
import { calculateFIRETargets } from './fire-targets';

export function realReturnOf(input: Pick<FIREInput, 'expectedReturn' | 'inflation'>): number {
  return (1 + input.expectedReturn) / (1 + input.inflation) - 1;
}

export function coastThresholdAtAge(input: FIREInput, age: number): number {
  const { regular } = calculateFIRETargets(input.annualExpenses, input.safeWithdrawalRate);
  return regular / Math.pow(1 + realReturnOf(input), Math.max(0, input.retirementAge - age));
}

/** Ends "Not ..." where no Coast-ready age exists: it is only looked for before the target retirement age. */
export function coastNotReached({ currentAge, retirementAge }: Pick<FIREInput, 'currentAge' | 'retirementAge'>): string {
  return retirementAge > currentAge ? `before ${retirementAge}` : 'yet';
}
