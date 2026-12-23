import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import type { FIREInput } from '@/types/fire.types';
import { formatCurrencyFull, formatPercent } from '@/lib/utils/format';

export interface SensitivityVariation {
  key: keyof FIREInput;
  label: string;
  values: number[];
  format: (n: number) => string;
}

export const SENSITIVITY_VARIATIONS: SensitivityVariation[] = [
  { key: 'savingsRate', label: 'Savings rate', values: [0.2, 0.3, 0.4], format: formatPercent },
  { key: 'annualExpenses', label: 'Annual expenses', values: [30000, 40000, 50000], format: formatCurrencyFull },
  { key: 'expectedReturn', label: 'Nominal return', values: [0.05, 0.07, 0.09], format: formatPercent },
  { key: 'safeWithdrawalRate', label: 'Safe withdrawal rate', values: [0.03, 0.04, 0.05], format: formatPercent },
  { key: 'currentNetWorth', label: 'Current net worth', values: [0, 50000, 150000], format: formatCurrencyFull },
];

export interface SensitivityRow {
  key: keyof FIREInput;
  label: string;
  valueText: string;
  isDefault: boolean;
  reachAge: number | null;
}

export function regularReachSensitivity(): SensitivityRow[] {
  return SENSITIVITY_VARIATIONS.flatMap((v) =>
    v.values.map((value) => ({
      key: v.key,
      label: v.label,
      valueText: v.format(value),
      isDefault: DEFAULT_INPUT[v.key] === value,
      reachAge: calculateFIRE({ ...DEFAULT_INPUT, [v.key]: value }).results.regular.reachAge,
    }))
  );
}
