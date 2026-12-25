import { axisTicks, type Chart } from '@/lib/seo/charts';
import { SITE_URL } from '@/lib/site';
import { formatCurrency } from '@/lib/utils/format';

// Twice the width a 360px phone leaves for the figure, so 2px here are 1px on the screen.
export const PHONE_WIDTH = 656;
const SIDE = 28;
const INNER = PHONE_WIDTH - SIDE * 2;
export const CHART_INK = '#0a0a0a';
export const CHART_MUTED = '#5f5f5f';
export const CHART_GRID = '#e5e5e5';
export const CHART_ASIDE = '#8a939f';
export const CHART_SERIES = ['#0D9488', '#b45309'];
const YEAR_STEP = 40;

type Align = 'flex-start' | 'center' | 'flex-end';

export type Op =
  | { kind: 'text'; text: string; x: number; y: number; width: number; size: number; color: string; align: Align }
  | { kind: 'box'; x: number; y: number; width: number; height: number; color: string; radius: string }
  | { kind: 'path'; d: string; color: string; width: number; dash?: string };

export const phoneFile = (file: string): string => file.replace(/\.png$/, '-phone.png');

export const phonePath = (chart: Pick<Chart, 'file'>): string => `/charts/${phoneFile(chart.file)}`;

export const tickText = (value: number, unit: Chart['unit']): string =>
  unit === 'usd' ? formatCurrency(value) : unit === 'pct' ? `${value}%` : String(value);

/** Measured on the drawn font: words take 0.44 to 0.5 of the size per letter, amounts up to 0.585. */
export const textWidth = (text: string, size: number): number => text.length * size * (/[a-z]/i.test(text) ? 0.51 : 0.59);

export function wrap(text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export function phoneChart(chart: Chart): { width: number; height: number; ops: Op[] } {
  const { body, unit } = chart;
  const ops: Op[] = [];
  let y = 28;
  const put = (text: string, x: number, top: number, width: number, size: number, color: string, align: Align = 'flex-start') =>
    ops.push({ kind: 'text', text, x, y: top, width, size, color, align });
  const say = (text: string, size: number, color: string, left = SIDE) => {
    for (const line of wrap(text, size, PHONE_WIDTH - SIDE - left)) {
      put(line, left, y, PHONE_WIDTH - SIDE - left, size, color);
      y += Math.round(size * 1.3);
    }
  };
  say(chart.title, 36, CHART_INK);
  y += 6;
  say(chart.subtitle, 25, CHART_MUTED);
  y += 24;

  if (body.kind === 'bars') {
    const ticks = axisTicks(Math.max(...body.bars.map((b) => b.value)));
    const highest = ticks[ticks.length - 1];
    const xOf = (value: number) => SIDE + (value / highest) * INNER;
    const oneLine = body.bars.every((b) => textWidth(b.label, 28) + 20 + textWidth(b.text, 28) <= INNER);
    const grid = { at: ops.length, top: y };
    const clear = (text: string, size: number, x: number) =>
      ops.push({ kind: 'box', x: x - 4, y, width: textWidth(text, size) + 8, height: Math.round(size * 1.32), color: '#ffffff', radius: '0' });
    for (const bar of body.bars) {
      if (oneLine) {
        clear(bar.label, 28, SIDE);
        clear(bar.text, 28, SIDE + INNER - textWidth(bar.text, 28));
        put(bar.label, SIDE, y, INNER, 28, CHART_INK);
        put(bar.text, SIDE, y, INNER, 28, CHART_MUTED, 'flex-end');
        y += 42;
      } else {
        for (const line of wrap(bar.label, 28, INNER)) {
          clear(line, 28, SIDE);
          say(line, 28, CHART_INK);
        }
        clear(bar.text, 28, SIDE);
        say(bar.text, 28, CHART_MUTED);
        y += 6;
      }
      ops.push({
        kind: 'box',
        x: SIDE,
        y,
        width: Math.max(4, xOf(bar.value) - SIDE),
        height: 18,
        color: bar.aside ? CHART_ASIDE : CHART_SERIES[0],
        radius: '0 6px 6px 0',
      });
      y += 18 + 26;
    }
    y -= 8;
    const every = Math.ceil((textWidth(tickText(highest, unit), 23) + 16) / (INNER / (ticks.length - 1)));
    const lines: Op[] = ticks.map((tick) => ({ kind: 'box', x: Math.min(xOf(tick), SIDE + INNER - 1), y: grid.top, width: 1, height: y - grid.top, color: CHART_GRID, radius: '0' }));
    ops.splice(grid.at, 0, ...lines);
    ticks.forEach((tick, i) => {
      if (i % every !== 0) return;
      const align = i === 0 ? 'flex-start' : i === ticks.length - 1 ? 'flex-end' : 'center';
      put(tickText(tick, unit), align === 'flex-start' ? SIDE : align === 'flex-end' ? SIDE + INNER - 140 : xOf(tick) - 70, y + 8, 140, 23, CHART_MUTED, align);
    });
    y += 60;
  } else {
    body.lines.forEach((line, i) => {
      ops.push({ kind: 'box', x: SIDE, y: y + 13, width: 32, height: 8, color: CHART_SERIES[i], radius: '4px' });
      say(line.name, 26, CHART_INK, SIDE + 46);
    });
    y += 20;
    const top = y;
    const bottom = top + 400;
    const ticks = axisTicks(Math.max(...body.lines.flatMap((l) => l.values)), [1, 2, 4, 5, 10]);
    const highest = ticks[ticks.length - 1];
    const left = SIDE + textWidth(tickText(highest, unit), 23) + 14;
    const right = SIDE + INNER - textWidth(body.reference.label, 25) - 10;
    const count = body.lines[0].values.length;
    const xOf = (year: number) => left + ((year - body.from) / ((count - 1) / 12)) * (right - left);
    const yOf = (value: number) => bottom - (value / highest) * (bottom - top);
    for (const tick of ticks) {
      ops.push({ kind: 'box', x: left, y: yOf(tick), width: right - left, height: 1, color: CHART_GRID, radius: '0' });
      put(tickText(tick, unit), SIDE, yOf(tick) - 15, left - 14 - SIDE, 23, CHART_MUTED, 'flex-end');
    }
    for (let year = Math.ceil(body.from / YEAR_STEP) * YEAR_STEP; xOf(year) <= right; year += YEAR_STEP) {
      put(String(year), xOf(year) - 40, bottom + 10, 80, 23, CHART_MUTED, 'center');
    }
    body.lines.forEach((line, i) => {
      const d = line.values.map((value, m) => `${m ? 'L' : 'M'}${xOf(body.from + m / 12).toFixed(1)} ${yOf(value).toFixed(1)}`).join(' ');
      ops.push({ kind: 'path', d, color: CHART_SERIES[i], width: 3 });
    });
    ops.push({ kind: 'path', d: `M${left} ${yOf(body.reference.value)} H${right}`, color: CHART_INK, width: 3, dash: '10 7' });
    put(body.reference.label, right + 8, yOf(body.reference.value) - 16, PHONE_WIDTH - right - 8, 25, CHART_INK);
    put(body.axis, left, bottom + 42, right - left, 23, CHART_MUTED, 'center');
    y = bottom + 92;
  }

  say(chart.source, 21, CHART_MUTED);
  say(new URL(SITE_URL).host, 21, CHART_MUTED);
  return { width: PHONE_WIDTH, height: Math.ceil(y + 20), ops };
}
