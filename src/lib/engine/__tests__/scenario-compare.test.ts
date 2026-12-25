import { describe, expect, it } from 'vitest';
import { DEFAULT_INPUT } from '@/constants/fire-defaults';
import { calculateFIRE } from '@/lib/engine/fire-calculator';
import { compareSentence, savingsFinding } from '@/lib/engine/scenario-compare';
import type { FIREInput, Scenario } from '@/types/fire.types';

const scenario = (name: string, change: Partial<FIREInput> = {}): Scenario => {
  const input = { ...DEFAULT_INPUT, ...change };
  return { id: name, name, input, output: calculateFIRE(input), createdAt: 0 };
};
const now = scenario('Now');
const savingsAt = (s: Scenario, age: number) => s.output.timeline.find((t) => t.age === age)!.netWorth;

describe('the heading over the two savings curves', () => {
  it('names who has more at the first scenario\'s retirement age, whichever comes first', () => {
    const more = scenario('Save half', { savingsRate: 0.5 });
    const gap = `$${(Math.round((savingsAt(more, 65) - savingsAt(now, 65)) / 1000) * 1000).toLocaleString('en-US')}`;
    expect(savingsFinding([now, more])).toBe(`At 65, Save half could have ${gap} more than Now`);
    expect(savingsFinding([more, now])).toBe(`At 65, Save half could have ${gap} more than Now`);
  });

  it('uses the last age both have when the retirement age is already past', () => {
    const older = scenario('Older', { currentAge: 70 });
    expect(savingsFinding([older, now])).toMatch(/^At 80, Now could have \$[\d,]+ more than Older$/);
  });

  it('says so when nothing differs', () => {
    expect(savingsFinding([now, scenario('Same')])).toBe('Both could have the same savings at 65');
    expect(compareSentence([now, scenario('Same')])).toBe('Both scenarios reach Regular FIRE at age 54.');
  });
});
