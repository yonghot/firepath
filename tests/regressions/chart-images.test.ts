// @vitest-environment node
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { GET, generateStaticParams } from '@/app/charts/[file]/route';
import { CHART_SIZE, allCharts, chartPath } from '@/lib/seo/charts';
import { PHONE_WIDTH, phoneChart, phoneFile, phonePath } from '@/lib/seo/phone-chart';

interface Picture {
  width: number;
  height: number;
  ink: (x: number, y: number) => boolean;
}

/** 8-bit RGBA without interlacing, which is what ImageResponse writes. */
function decodePng(file: Buffer): Picture {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  expect([...file.subarray(24, 29)]).toEqual([8, 6, 0, 0, 0]);
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length; ) {
    const length = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * 4;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const value = raw[y * (stride + 1) + 1 + i];
      const left = i >= 4 ? out[y * stride + i - 4] : 0;
      const up = y > 0 ? out[(y - 1) * stride + i] : 0;
      const corner = y > 0 && i >= 4 ? out[(y - 1) * stride + i - 4] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      out[y * stride + i] = value + [0, left, up, (left + up) >> 1, paeth][filter];
    }
  }
  return { width, height, ink: (x, y) => out[(y * width + x) * 4] < 200 || out[(y * width + x) * 4 + 1] < 200 || out[(y * width + x) * 4 + 2] < 200 };
}

const draw = async (file: string): Promise<Picture> => {
  const response = await GET(new Request('https://example.test'), { params: Promise.resolve({ file }) });
  expect(response.status, file).toBe(200);
  return decodePng(Buffer.from(await response.arrayBuffer()));
};

const columns = (p: Picture, from: number, to: number) => {
  const found: string[] = [];
  for (let x = from; x < to; x++) for (let y = 0; y < p.height; y++) if (p.ink(x, y)) found.push(`${x},${y}`);
  return found.slice(0, 3);
};

const charts = [...allCharts().values()];

describe('chart images', { timeout: 60_000 }, () => {
  it('there is a wide and a phone image for every chart', () => {
    expect(generateStaticParams().map((p) => p.file).sort()).toEqual(charts.flatMap((c) => [c.file, phoneFile(c.file)]).sort());
    for (const chart of charts) {
      expect(chartPath(chart)).toBe(`/charts/${chart.file}`);
      expect(phonePath(chart)).toBe(`/charts/${phoneFile(chart.file)}`);
    }
  });

  it.each(charts.map((c) => [phoneFile(c.file), c] as const))('%s: the declared size, and nothing runs off a side', async (file, chart) => {
    const picture = await draw(file);
    const { width, height, ops } = phoneChart(chart);
    expect([picture.width, picture.height]).toEqual([width, height]);
    expect(width).toBe(PHONE_WIDTH);
    expect(columns(picture, 0, 12)).toEqual([]);
    expect(columns(picture, width - 12, width)).toEqual([]);
    // 21px in the file is about 10.5px on a 360px screen; nothing may be smaller.
    for (const op of ops) if (op.kind === 'text') expect(op.size, op.text).toBeGreaterThanOrEqual(21);
  });

  it.each(charts.map((c) => c.file))('%s: 1200 pixels wide, and nothing runs off a side', async (file) => {
    const picture = await draw(file);
    expect([picture.width, picture.height]).toEqual([CHART_SIZE.width, CHART_SIZE.height]);
    expect(columns(picture, 0, 12)).toEqual([]);
    expect(columns(picture, picture.width - 12, picture.width)).toEqual([]);
  });

  it('any other file name is not found', async () => {
    const response = await GET(new Request('https://example.test'), { params: Promise.resolve({ file: 'other.png' }) });
    expect(response.status).toBe(404);
  });
});
