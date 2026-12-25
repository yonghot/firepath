import { CHART_SIZE, chartPath, type Chart } from '@/lib/seo/charts';
import { phoneChart, phonePath } from '@/lib/seo/phone-chart';

interface ChartFigureProps {
  chart: Chart;
}

export function ChartFigure({ chart }: ChartFigureProps) {
  const phone = phoneChart(chart);
  return (
    <figure className="max-w-3xl">
      <picture>
        <source media="(max-width: 639px)" srcSet={phonePath(chart)} width={phone.width} height={phone.height} />
        {/* eslint-disable-next-line @next/next/no-img-element -- prebuilt PNG at a fixed URL, nothing to optimize */}
        <img
          src={chartPath(chart)}
          width={CHART_SIZE.width}
          height={CHART_SIZE.height}
          alt={chart.alt}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-lg bg-white dark:p-2"
        />
      </picture>
      <figcaption className="mt-2 max-w-note text-sm text-muted-foreground">{chart.caption}</figcaption>
    </figure>
  );
}
