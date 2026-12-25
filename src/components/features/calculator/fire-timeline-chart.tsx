'use client';

import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { FIREOutput } from '@/types/fire.types';
import { FIRE_COLORS, FIRE_TYPES } from '@/constants/fire-colors';
import { chartRange } from '@/lib/engine/result-view';
import { formatCurrency, formatCurrencyFull } from '@/lib/utils/format';

interface ChartTooltipContentProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: number;
}

function ChartTooltipContent({ active, payload, label }: ChartTooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground tabular-nums">
      <p className="text-muted-foreground">Age {label}</p>
      <p className="font-medium">{formatCurrencyFull(payload[0].value)}</p>
    </div>
  );
}

const axisAmount = (v: number) => (v === 0 ? '$0' : v >= 1_000_000 ? `$${Number((v / 1_000_000).toFixed(2))}M` : formatCurrency(v));

interface FIRETimelineChartProps {
  output: FIREOutput;
}

export function FIRETimelineChart({ output }: FIRETimelineChartProps) {
  const { ages, ticks, top, amountTicks } = chartRange(output);
  const data = output.timeline.filter((t) => t.age <= ages[1]);
  const savedAt = new Map(data.map((t) => [t.age, t.netWorth]));
  return (
    <div className="h-64 w-full tabular-nums sm:h-80">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
        <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} className="stroke-border" />
          <XAxis
            dataKey="age"
            type="number"
            domain={ages}
            ticks={ticks}
            tickFormatter={(age: number) => (age === ticks[0] ? `Age ${age}` : String(age))}
            tick={{ fontSize: 14, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
            height={28}
          />
          <YAxis
            domain={[0, top]}
            ticks={amountTicks}
            tickFormatter={axisAmount}
            tick={{ fontSize: 14, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
            width={62}
          />
          <Tooltip content={<ChartTooltipContent />} />
          <Area
            type="monotone"
            dataKey="netWorth"
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill="var(--primary)"
            fillOpacity={0.08}
            isAnimationActive={false}
          />
          {FIRE_TYPES.map((type) => {
            const age = output.results[type].reachAge;
            return age === null || !savedAt.has(age) ? null : (
              <ReferenceDot
                key={type}
                x={age}
                y={savedAt.get(age)}
                r={type === 'regular' ? 9 : 6}
                fill={FIRE_COLORS[type]}
                stroke="var(--background)"
                strokeWidth={2}
              />
            );
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
