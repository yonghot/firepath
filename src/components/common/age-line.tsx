import { cn } from '@/lib/utils';

export interface AgeMark {
  key: string;
  age: number;
  color: string;
  strong?: boolean;
}

const LINE_TOP = 40;
const STACK = 16;
const DOT_TOP = 16;
const NARROWEST_GAP = 4.2;
const NUMBER_GAP = 7;

interface AgeLineProps {
  from: number;
  to: number;
  marks: AgeMark[];
  segment?: [number, number];
  label: string;
  startText?: string;
  endText?: string;
  className?: string;
}

export function AgeLine({
  from,
  to,
  marks,
  segment,
  label,
  startText = `${from} now`,
  endText = String(to),
  className,
}: AgeLineProps) {
  const at = (age: number) => (to > from ? Math.min(100, Math.max(0, ((age - from) / (to - from)) * 100)) : 0);
  const lastOnLevel: number[] = [];
  const placed = [...marks]
    .sort((a, b) => a.age - b.age || Number(b.strong ?? false) - Number(a.strong ?? false))
    .map((mark) => {
      const left = at(mark.age);
      let level = 0;
      while (lastOnLevel[level] !== undefined && left - lastOnLevel[level] < NARROWEST_GAP) level++;
      lastOnLevel[level] = left;
      return { ...mark, left, level };
    });
  const answer = placed.find((mark) => mark.strong);
  const above = answer ? Math.max(...placed.filter((mark) => Math.abs(mark.left - answer.left) < NUMBER_GAP).map((mark) => mark.level)) : 0;
  const line = Math.max(answer ? LINE_TOP + above * STACK : 0, DOT_TOP + Math.max(0, lastOnLevel.length - 1) * STACK);
  return (
    <div role="img" aria-label={label} className={cn('px-2 tabular-nums', className)} data-age-line="true">
      <div className="relative" style={{ height: line + 14 }}>
        <span className="absolute inset-x-0 h-1 rounded-full bg-border" style={{ top: line - 2 }} />
        {segment && segment[1] > segment[0] && (
          <span
            className="absolute h-1 rounded-full bg-primary"
            style={{ top: line - 2, left: `${at(segment[0])}%`, width: `${at(segment[1]) - at(segment[0])}%` }}
          />
        )}
        {placed.map((mark) => (
          <span key={mark.key} className="absolute" style={{ left: `${mark.left}%`, top: line - mark.level * STACK }}>
            {mark.level > 0 && <span className="absolute w-0.5 -translate-x-1/2 bg-muted-foreground" style={{ height: mark.level * STACK }} />}
            <span
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card',
                mark.strong ? 'size-5' : 'size-3',
              )}
              style={{ backgroundColor: mark.color }}
            />
            {mark.strong && (
              <span className="absolute bottom-3 -translate-x-1/2 text-base font-semibold" style={{ marginBottom: (above - mark.level) * STACK }}>
                {mark.age}
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="flex justify-between text-sm text-muted-foreground">
        <span className="-ml-2">{startText}</span>
        <span className="-mr-2">{endText}</span>
      </div>
    </div>
  );
}
