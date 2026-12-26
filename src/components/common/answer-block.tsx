import type { ReactNode } from 'react';
import { DataTable, TwoLines } from '@/components/common/data-table';
import type { GeoAnswerEntity } from '@/lib/seo/geo';
import { formatIsoDate } from '@/lib/utils/format';

interface AnswerBlockProps {
  entity: GeoAnswerEntity;
  /** Distinguishes multiple answer blocks' heading ids on one page. */
  idPrefix?: string;
  className?: string;
  /** Heading, answer and sources only, for a page whose header already shows the date. */
  summaryOnly?: boolean;
}

const withNote = (value: string): ReactNode => {
  const [, amount, note] = /^(\$[\d,.]+) (.+)$/.exec(value) ?? [];
  return amount ? <TwoLines value={amount} note={note} /> : value;
};

export function AnswerBlock({ entity, idPrefix = 'geo-answer', className, summaryOnly = false }: AnswerBlockProps) {
  const { query, answer, lastUpdated, tableHeaders, tableRows, factors, stats } = entity;

  return (
    <section aria-labelledby={`${idPrefix}-heading`} data-visit-section="short-answer" className={className}>
      <h2 id={`${idPrefix}-heading`} className="max-w-read scroll-mt-20 text-2xl font-semibold text-balance">
        {query}
      </h2>
      <p className="mt-3 max-w-read">{answer}</p>

      {!summaryOnly && (
        <>
          <div className="mt-6">
            <DataTable caption={`Data breakdown for ${query}`} headers={tableHeaders} rows={tableRows.map((row) => [row.label, ...row.values.map(withNote)])} />
          </div>
          <h3 className="mt-8 text-lg font-semibold">Factors that affect this number</h3>
          <ul className="mt-2 max-w-read list-disc space-y-1 pl-5">
            {factors.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6 max-w-note space-y-1 text-sm text-muted-foreground empty:hidden">
        {!summaryOnly && (
          <p>
            Updated <time dateTime={lastUpdated}>{formatIsoDate(lastUpdated)}</time>.
          </p>
        )}
        {stats.map((s, i) => (
          <p key={i}>
            {s.text} —{' '}
            {s.sourceUrl ? (
              <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
                {s.sourceLabel}
              </a>
            ) : (
              <span>{s.sourceLabel}</span>
            )}
          </p>
        ))}
      </div>
    </section>
  );
}
