import { ImageResponse } from 'next/og';
import { CHART_SIZE, allCharts, axisTicks, type Chart } from '@/lib/seo/charts';
import {
  CHART_ASIDE,
  CHART_GRID as GRID,
  CHART_INK as INK,
  CHART_MUTED as MUTED,
  CHART_SERIES as SERIES,
  phoneChart,
  phoneFile,
  tickText,
} from '@/lib/seo/phone-chart';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return [...allCharts().keys()].flatMap((file) => [{ file }, { file: phoneFile(file) }]);
}

const MARGIN = 48;
const RIGHT = CHART_SIZE.width - MARGIN;
const PLOT_BOTTOM = 530;

// Satori measures word by word and leaves uneven gaps; one unbroken run keeps them even.
const keepTogether = (text: string) => text.replaceAll(' ', '\u00a0');

type Box = { left: number; top: number; width?: number; height?: number };

function Text({
  children,
  size,
  color = INK,
  align = 'flex-start',
  ...box
}: Box & { children: string; size: number; color?: string; align?: 'flex-start' | 'center' | 'flex-end' }) {
  return (
    <div
      style={{
        position: 'absolute',
        display: 'flex',
        justifyContent: align,
        whiteSpace: 'nowrap',
        fontSize: size,
        lineHeight: 1.2,
        color,
        ...box,
      }}
    >
      {keepTogether(children)}
    </div>
  );
}

function Mark({ color, radius = '0', ...box }: Required<Box> & { color: string; radius?: string }) {
  return <div style={{ position: 'absolute', background: color, borderRadius: radius, ...box }} />;
}

function Bars({ bars, unit }: Extract<Chart['body'], { kind: 'bars' }> & { unit: Chart['unit'] }) {
  const top = 150;
  const left = MARGIN + 8;
  const right = RIGHT - 40;
  const ticks = axisTicks(Math.max(...bars.map((b) => b.value)));
  const x = (value: number) => left + (value / ticks[ticks.length - 1]) * (right - left);
  const pitch = (PLOT_BOTTOM - top) / bars.length;
  const [size, thick] = bars.length > 5 ? [22, 16] : [25, 20];
  const content = size * 1.2 + 5 + thick;
  return (
    <div style={{ display: 'flex' }}>
      {ticks.map((tick) => (
        <div key={tick} style={{ display: 'flex' }}>
          <Mark left={x(tick)} top={top} width={1} height={PLOT_BOTTOM - top} color={GRID} />
          <Text left={x(tick) - 60} top={PLOT_BOTTOM + 8} width={120} align="center" size={20} color={MUTED}>
            {tickText(tick, unit)}
          </Text>
        </div>
      ))}
      {bars.map((bar, i) => {
        const textTop = top + pitch * i + (pitch - content) / 2;
        return (
          <div key={bar.label} style={{ display: 'flex' }}>
            <div
              style={{
                position: 'absolute',
                left: left + 2,
                top: textTop,
                display: 'flex',
                paddingRight: 8,
                whiteSpace: 'nowrap',
                fontSize: size,
                lineHeight: 1.2,
                background: '#ffffff',
              }}
            >
              <div style={{ marginRight: 16, color: INK }}>{keepTogether(bar.label)}</div>
              <div style={{ color: MUTED }}>{keepTogether(bar.text)}</div>
            </div>
            <Mark
              left={left}
              top={textTop + content - thick}
              width={Math.max(3, x(bar.value) - left)}
              height={thick}
              color={bar.aside ? CHART_ASIDE : SERIES[0]}
              radius="0 4px 4px 0"
            />
          </div>
        );
      })}
    </div>
  );
}

const YEAR_STEP = 20;

function Lines({ from, lines, reference, axis, unit }: Extract<Chart['body'], { kind: 'lines' }> & { unit: Chart['unit'] }) {
  const top = 190;
  const left = MARGIN + 62;
  const right = RIGHT - 62;
  const count = lines[0].values.length;
  const ticks = axisTicks(Math.max(...lines.flatMap((l) => l.values)), [1, 2, 4, 5, 10]);
  const x = (year: number) => left + ((year - from) / ((count - 1) / 12)) * (right - left);
  const y = (value: number) => PLOT_BOTTOM - (value / ticks[ticks.length - 1]) * (PLOT_BOTTOM - top);
  const firstTick = Math.ceil(from / YEAR_STEP) * YEAR_STEP;
  const years = Array.from({ length: 12 }, (_, i) => firstTick + i * YEAR_STEP).filter((year) => x(year) <= right);
  const path = (values: readonly number[]) =>
    values.map((value, i) => `${i ? 'L' : 'M'}${x(from + i / 12).toFixed(1)} ${y(value).toFixed(1)}`).join(' ');
  return (
    <div style={{ display: 'flex' }}>
      {ticks.map((tick) => (
        <div key={tick} style={{ display: 'flex' }}>
          <Mark left={left} top={y(tick)} width={right - left} height={1} color={GRID} />
          <Text left={MARGIN - 48} top={y(tick) - 12} width={98} align="flex-end" size={20} color={MUTED}>
            {tickText(tick, unit)}
          </Text>
        </div>
      ))}
      {years.map((year) => (
        <Text key={year} left={x(year) - 40} top={PLOT_BOTTOM + 8} width={80} align="center" size={20} color={MUTED}>
          {String(year)}
        </Text>
      ))}
      <svg
        width={CHART_SIZE.width}
        height={CHART_SIZE.height}
        viewBox={`0 0 ${CHART_SIZE.width} ${CHART_SIZE.height}`}
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        {lines.map((line, i) => (
          <path key={line.name} d={path(line.values)} fill="none" stroke={SERIES[i]} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        <path d={`M${left} ${y(reference.value)} H${right}`} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="10 7" />
      </svg>
      <Text left={right + 10} top={y(reference.value) - 14} size={24}>
        {reference.label}
      </Text>
      <div style={{ position: 'absolute', left: MARGIN + 8, top: 140, display: 'flex', fontSize: 24, lineHeight: 1.2, color: INK }}>
        {lines.map((line, i) => (
          <div key={line.name} style={{ display: 'flex', alignItems: 'center', marginRight: 36 }}>
            <div style={{ width: 28, height: 6, marginRight: 10, borderRadius: 3, background: SERIES[i] }} />
            {keepTogether(line.name)}
          </div>
        ))}
      </div>
      <Text left={left} width={right - left} top={PLOT_BOTTOM + 32} align="center" size={18} color={MUTED}>
        {axis}
      </Text>
    </div>
  );
}

const HEADERS = { 'Cache-Control': 'public, max-age=86400' };

function phoneImage(chart: Chart) {
  const { width, height, ops } = phoneChart(chart);
  return new ImageResponse(
    (
      <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', background: '#ffffff' }}>
        {ops.map((op, i) =>
          op.kind === 'text' ? (
            <Text key={i} left={op.x} top={op.y} width={op.width} size={op.size} color={op.color} align={op.align}>
              {op.text}
            </Text>
          ) : op.kind === 'box' ? (
            <Mark key={i} left={op.x} top={op.y} width={op.width} height={op.height} color={op.color} radius={op.radius} />
          ) : (
            <svg key={i} width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d={op.d} fill="none" stroke={op.color} strokeWidth={op.width} strokeDasharray={op.dash} strokeLinejoin="round" />
            </svg>
          ),
        )}
      </div>
    ),
    { width, height, headers: HEADERS },
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const phone = [...allCharts().values()].find((c) => phoneFile(c.file) === file);
  if (phone) return phoneImage(phone);
  const chart = allCharts().get(file);
  if (!chart) return new Response('Not found', { status: 404 });
  const { body, unit } = chart;
  return new ImageResponse(
    (
      <div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', background: '#ffffff' }}>
        <Text left={MARGIN} top={32} size={chart.title.length > 52 ? 34 : 40}>
          {chart.title}
        </Text>
        <Text left={MARGIN} top={90} size={24} color={MUTED}>
          {chart.subtitle}
        </Text>
        {body.kind === 'bars' ? <Bars {...body} unit={unit} /> : <Lines {...body} unit={unit} />}
        <Text left={MARGIN} top={592} size={18} color={MUTED}>
          {chart.source}
        </Text>
        <Text left={0} width={RIGHT} top={592} align="flex-end" size={18} color={MUTED}>
          {new URL(SITE_URL).host}
        </Text>
      </div>
    ),
    { ...CHART_SIZE, headers: HEADERS },
  );
}
