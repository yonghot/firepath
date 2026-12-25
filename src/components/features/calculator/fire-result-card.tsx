'use client';

import type { FIREType, FIREResult } from '@/types/fire.types';
import { Card, CardContent } from '@/components/ui/card';
import { FIRE_LABELS, FIRE_DESCRIPTIONS } from '@/constants/fire-colors';
import { formatCurrency, formatCurrencyFull } from '@/lib/utils/format';

interface FIREResultCardProps {
  type: FIREType;
  result: FIREResult;
  color: string;
  isHighlighted: boolean;
  onHover: (type: FIREType | null) => void;
  coastThresholdAtReach?: number;
  notReady?: string;
}

export function FIREResultCard({
  type,
  result,
  color,
  isHighlighted,
  onHover,
  coastThresholdAtReach,
  notReady,
}: FIREResultCardProps) {
  const { reachAge, targetAmount, yearsToReach, monthlyPassiveIncome } = result;
  const isCoast = type === 'coast';

  return (
    <Card
      className={`relative overflow-hidden transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isHighlighted ? 'shadow-md scale-[1.02]' : 'shadow-sm hover:shadow-md'
      }`}
      style={{ borderLeftWidth: '4px', borderLeftColor: color }}
      tabIndex={0}
      role="button"
      aria-label={
        isCoast
          ? `${FIRE_LABELS[type]} — ${reachAge === null && notReady ? `not coast-ready ${notReady}` : `coast-ready at age ${reachAge ?? '80+'}`}, seed needed today ${formatCurrency(targetAmount)}`
          : `${FIRE_LABELS[type]} — reach age ${reachAge ?? '80+'}, target ${formatCurrency(targetAmount)}`
      }
      onMouseEnter={() => onHover(type)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(type)}
      onBlur={() => onHover(null)}
    >
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>
            {FIRE_LABELS[type]}
          </span>
        </div>

        {isCoast && <p className="text-xs text-muted-foreground">Coast-ready at age</p>}
        <div className="text-3xl font-bold tabular-nums">
          {reachAge !== null ? (
            <span>
              {reachAge}
              {!isCoast && <span className="text-sm font-normal text-muted-foreground"> yrs</span>}
            </span>
          ) : (
            <span className="text-lg text-muted-foreground">{notReady ? `Not ${notReady}` : '80+'}</span>
          )}
        </div>

        <p className="text-xs text-muted-foreground line-clamp-1">{FIRE_DESCRIPTIONS[type]}</p>

        <div className="space-y-1 pt-1 border-t text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{isCoast ? 'Seed needed today' : 'Target'}</span>
            <span className="font-medium tabular-nums">{formatCurrency(targetAmount)}</span>
          </div>
          {yearsToReach !== null && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">In</span>
              <span className="font-medium tabular-nums">{yearsToReach} years</span>
            </div>
          )}
          {isCoast && reachAge !== null && coastThresholdAtReach !== undefined && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Threshold at age {reachAge}</span>
              <span className="font-medium tabular-nums">{formatCurrency(coastThresholdAtReach)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">{isCoast ? 'Monthly at retirement' : 'Monthly'}</span>
            <span className="font-medium tabular-nums">{formatCurrencyFull(monthlyPassiveIncome)}/mo</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
