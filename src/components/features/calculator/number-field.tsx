'use client';

import { useId, useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { commitDraft, fieldText, rangeNote, startDraft, type FieldDraft, type FieldUnit } from '@/lib/utils/number-field';
import { selectOnFocus } from '@/lib/utils/select-on-focus';
import { cn } from '@/lib/utils';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: FieldUnit;
  /** What the number is counted in or by, shown after it inside the field. */
  per?: string;
  onChange: (value: number) => void;
  /** Id of a note about this field that stands elsewhere in the form. */
  hintId?: string;
  className?: string;
}

export function NumberField({
  label,
  value,
  min,
  max,
  step,
  unit,
  per,
  onChange,
  hintId,
  className,
}: NumberFieldProps) {
  const inputId = useId();
  const [draft, setDraft] = useState<FieldDraft | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const report = (typed: FieldDraft | null) => {
    const next = commitDraft(typed, value, unit, min, max);
    if (typed !== null) setNote(rangeNote(typed.text, unit, min, max));
    setDraft(null);
    if (next !== null) onChange(next);
  };
  const after = [unit === 'percent' ? '%' : null, per].filter(Boolean).join(' ');

  return (
    <div data-field="true" className={cn('min-w-0', className)}>
      <label id={`${inputId}-label`} htmlFor={inputId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="flex h-12 items-center gap-1 rounded-lg border border-field bg-card px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30">
        {unit === 'dollar' && (
          <span aria-hidden="true" className="text-muted-foreground">
            $
          </span>
        )}
        <input
          id={inputId}
          type="text"
          inputMode={unit === 'year' ? 'numeric' : 'decimal'}
          autoComplete="off"
          value={fieldText(draft, value, unit)}
          aria-describedby={`${inputId}-unit ${inputId}-note${hintId ? ` ${hintId}` : ''}`}
          onFocus={selectOnFocus}
          onChange={(e) => {
            const typed = startDraft(e.target.value, value);
            // Without focus this is useEarlyInput replaying text the visitor has already left, so no blur will follow.
            if (document.activeElement === e.target) setDraft(typed);
            else report(typed);
          }}
          onBlur={() => report(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              report(draft);
            } else if (e.key === 'Escape') {
              setDraft(null);
            }
          }}
          className="h-full w-full min-w-0 bg-transparent text-base tabular-nums outline-none"
        />
        <span id={`${inputId}-unit`} className={cn('shrink-0 text-sm text-muted-foreground', !after && 'sr-only')}>
          {after || (unit === 'dollar' ? 'dollars' : 'years')}
        </span>
      </div>
      <p id={`${inputId}-note`} role="status" className="text-sm text-muted-foreground empty:hidden">
        {note}
      </p>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        // "edge" measures the thumb, and a slider that starts hidden (below lg, closed <details>) has no layout to measure.
        thumbAlignment="center"
        onValueChange={(val) => {
          setNote(null);
          onChange(Array.isArray(val) ? val[0] : val);
        }}
        className="hidden cursor-pointer pt-3 lg:block"
        aria-labelledby={`${inputId}-label`}
      />
    </div>
  );
}
