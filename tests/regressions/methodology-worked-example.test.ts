import { describe, expect, it, vi } from 'vitest';
import { preloadPages, renderPage } from './helpers/render-pages';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

await preloadPages(['/methodology']);

describe('methodology Coast seed worked example', () => {
  it('the printed quotient follows from the printed target, rate and years', async () => {
    const html = await renderPage('/methodology');
    const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&amp;/g, ' ').replace(/\s+/g, ' ');
    const m = /\$([\d,]+) ÷ \(1 \+ ([\d.]+)%\)\^ ?(\d+) = \$([\d,]+)/.exec(text);
    expect(m).not.toBeNull();
    const [target, ratePct, years, printed] = [Number(m![1].replace(/,/g, '')), Number(m![2]), Number(m![3]), Number(m![4].replace(/,/g, ''))];
    expect(Math.abs(target / (1 + ratePct / 100) ** years - printed)).toBeLessThanOrEqual(1);
  });
});
