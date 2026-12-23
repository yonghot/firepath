import { CHART_SIZE, chartPath, type Chart } from '@/lib/seo/charts';

export function ChartFigure({ chart }: { chart: Chart }) {
  return (
    <figure>
      <div role="group" aria-label={chart.title} tabIndex={0} className="overflow-x-auto rounded-xl border bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- prebuilt PNG at a fixed URL, nothing to optimize */}
        <img
          src={chartPath(chart)}
          width={CHART_SIZE.width}
          height={CHART_SIZE.height}
          alt={chart.alt}
          loading="lazy"
          decoding="async"
          className="h-auto w-full min-w-xl sm:min-w-0"
        />
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-muted-foreground">{chart.caption}</figcaption>
    </figure>
  );
}
