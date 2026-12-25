'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import type { Scenario } from '@/types/fire.types';
import { FIRE_COLORS, FIRE_LABELS, FIRE_TYPES } from '@/constants/fire-colors';
import { resultRows } from '@/lib/engine/result-view';
import { ageDifference, compareSentence, mergeTimelines, savingsFinding } from '@/lib/engine/scenario-compare';
import { formatCurrency, formatCurrencyFull } from '@/lib/utils/format';

const SCENARIO_COLORS = ['var(--primary)', 'var(--foreground)'] as const;

interface ScenarioComparisonProps {
  scenarios: [Scenario, Scenario];
  onBack: () => void;
}

interface ComparisonPartProps {
  scenarios: [Scenario, Scenario];
}

interface ComparisonTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: number;
}

function ComparisonTooltip({ active, payload, label }: ComparisonTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground tabular-nums">
      <p className="text-muted-foreground">Age {label}</p>
      {payload.map((entry) => (
        <p key={entry.name}>
          {entry.name}: <span className="font-medium">{formatCurrencyFull(entry.value)}</span>
        </p>
      ))}
      {payload.length === 2 && <p>Difference: {formatCurrencyFull(Math.abs(payload[0].value - payload[1].value))}</p>}
    </div>
  );
}

function ComparisonChart({ scenarios }: ComparisonPartProps) {
  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap gap-x-6 text-sm">
        {scenarios.map((scenario, i) => (
          <span key={scenario.id} className="flex items-center gap-2">
            <svg width="24" height="4" aria-hidden="true">
              <line x1="0" y1="2" x2="24" y2="2" stroke={SCENARIO_COLORS[i]} strokeWidth="3" strokeDasharray={i ? '6 4' : undefined} />
            </svg>
            {scenario.name}
          </span>
        ))}
      </figcaption>
      <div className="h-64 w-full tabular-nums sm:h-80">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
          <AreaChart data={mergeTimelines(scenarios[0], scenarios[1])} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} className="stroke-border" />
            <XAxis
              dataKey="age"
              type="number"
              domain={['dataMin', 'dataMax']}
              tick={{ fontSize: 14, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              height={28}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrency(v)}
              tick={{ fontSize: 14, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              width={62}
            />
            <Tooltip content={<ComparisonTooltip />} />
            {(['netWorthA', 'netWorthB'] as const).map((key, i) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                name={scenarios[i].name}
                stroke={SCENARIO_COLORS[i]}
                strokeWidth={2.5}
                strokeDasharray={i ? '6 4' : undefined}
                fill={SCENARIO_COLORS[i]}
                fillOpacity={0.06}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

function ComparisonTable({ scenarios }: ComparisonPartProps) {
  const rows = scenarios.map(({ input, output }) => resultRows(input, output));
  return (
    <table className="w-full table-fixed border-collapse tabular-nums">
      <caption className="sr-only">Age reached, amount needed by then and monthly income of each FIRE type in both scenarios</caption>
      <thead>
        <tr className="align-bottom text-sm text-muted-foreground">
          <th scope="col" className="w-[34%] pb-2 text-left font-normal">
            FIRE type
          </th>
          {scenarios.map((scenario) => (
            <th key={scenario.id} scope="col" className="pb-2 pl-3 text-right font-normal [overflow-wrap:anywhere]">
              {scenario.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FIRE_TYPES.map((type) => (
          <tr key={type} className="border-t align-baseline">
            <th scope="row" className="py-2.5 text-left font-medium">
              <span className="flex items-baseline gap-2">
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: FIRE_COLORS[type] }} />
                <span className="min-w-0">
                  {FIRE_LABELS[type].replace(' FIRE', '')}
                </span>
              </span>
            </th>
            {scenarios.map((scenario, i) => {
              const row = rows[i].find((r) => r.type === type)!;
              return (
                <td key={scenario.id} className="py-2.5 pl-3 text-right">
                  {row.age === null ? row.ageText : `Age ${row.age}`}{' '}
                  {i === 1 && <span className="block text-sm">{ageDifference(scenarios, type)}</span>}{' '}
                  <span className="block text-sm text-muted-foreground">{row.amountText}</span>{' '}
                  {type !== 'coast' && (
                    <span className="block text-sm text-muted-foreground">
                      {formatCurrencyFull(scenario.output.results[type].monthlyPassiveIncome)}/mo
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ScenarioComparison({ scenarios, onBack }: ScenarioComparisonProps) {
  return (
    <section
      id="fire-results"
      tabIndex={-1}
      aria-labelledby="comparison-heading"
      className="scroll-mt-20 rounded-xl border bg-card p-4 outline-none sm:p-8"
    >
      <Button variant="ghost" className="-ml-2.5" onClick={onBack}>
        Back to one scenario
      </Button>
      <h2 id="comparison-heading" className="mt-2 text-2xl font-semibold [overflow-wrap:anywhere]">
        {scenarios[0].name} vs {scenarios[1].name}
      </h2>
      <p className="mt-3 mb-6 max-w-read text-lg">{compareSentence(scenarios)}</p>
      <ComparisonTable scenarios={scenarios} />
      <h3 className="mt-10 text-lg font-semibold [overflow-wrap:anywhere]">{savingsFinding(scenarios)}</h3>
      <p className="mb-3 text-sm text-muted-foreground">Savings by age, in today&apos;s dollars</p>
      <ComparisonChart scenarios={scenarios} />
    </section>
  );
}
