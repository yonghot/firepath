import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AgeLine, type AgeMark } from '../age-line';

const LABEL = 'Ages from 30 to 80. Reached: Coast at 42, Barista at 43, Regular at 54, Fat at 61.';
const marks: AgeMark[] = [
  { key: 'coast', age: 42, color: '#111111' },
  { key: 'barista', age: 43, color: '#222222' },
  { key: 'regular', age: 54, color: '#333333', strong: true },
  { key: 'fat', age: 61, color: '#444444' },
];

const html = renderToStaticMarkup(createElement(AgeLine, { from: 30, to: 80, marks, label: LABEL }));
const tops = [...html.matchAll(/<span class="absolute" style="left:([\d.]+)%;top:([\d.]+)px">/g)].map((m) => ({ left: Number(m[1]), top: Number(m[2]) }));
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('AgeLine', () => {
  it('is one picture whose label names every age', () => {
    expect(html).toMatch(/^<div role="img" aria-label="/);
    for (const { age } of marks) expect(LABEL).toContain(`at ${age}`);
    expect(html).toContain(`aria-label="${LABEL}"`);
  });

  it('lifts a mark that would sit on its neighbour, and leaves the others on the line', () => {
    expect(tops).toHaveLength(4);
    const [coast, barista, regular, fat] = tops;
    expect(barista.left - coast.left).toBeLessThan(4.2);
    expect(barista.top).toBeLessThan(coast.top);
    expect(regular.top).toBe(coast.top);
    expect(fat.top).toBe(coast.top);
  });

  it('writes the age of the answer once and no other mark age', () => {
    expect(text).toBe('54 30 now 80');
  });

  it('leaves no room above the line when no age is written there', () => {
    const height = (list: AgeMark[]) => Number(/height:(\d+)px/.exec(renderToStaticMarkup(createElement(AgeLine, { from: 50, to: 65, marks: list, label: 'x' })))![1]);
    expect(height([])).toBeLessThan(height([{ key: 'retire', age: 58, color: '#111111', strong: true }]));
  });

  it('keeps a mark past either end on the line', () => {
    const out = renderToStaticMarkup(createElement(AgeLine, { from: 30, to: 80, marks: [{ key: 'a', age: 95, color: '#000000' }], label: 'x' }));
    expect(out).toContain('left:100%');
  });
});
