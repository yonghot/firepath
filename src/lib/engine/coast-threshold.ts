import type { FIREInput } from '@/types/fire.types';
import { calculateFIRETargets } from './fire-targets';

export function realReturnOf(input: Pick<FIREInput, 'expectedReturn' | 'inflation'>): number {
  return (1 + input.expectedReturn) / (1 + input.inflation) - 1;
}

export function coastThresholdAtAge(input: FIREInput, age: number): number {
  const { regular } = calculateFIRETargets(input.annualExpenses, input.safeWithdrawalRate);
  return regular / Math.pow(1 + realReturnOf(input), input.retirementAge - age);
}
