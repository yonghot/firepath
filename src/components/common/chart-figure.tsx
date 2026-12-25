import { CHART_SIZE, chartPath, type Chart } from '@/lib/seo/charts';
import { phoneChart, phonePath } from '@/lib/seo/phone-chart';

export function ChartFigure({ chart }: { chart: Chart }) {
  const phone = phoneChart(chart);
  return (
    <figure>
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
          className="h-auto w-full rounded-xl border bg-white"
        />
      </picture>
      <figcaption className="mt-2 text-xs leading-relaxed text-muted-foreground">{chart.caption}</figcaption>
    </figure>
  );
}
