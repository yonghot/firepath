import type { ContentPage } from '@/lib/content-pages';

const databaseGuide = (slug: string, title: string, description: string): ContentPage => ({
  path: `/guide/${slug}`,
  canonicalPath: `/guide/${slug}`,
  title,
  description,
  kind: 'spoke',
  requiresDbContent: true,
});

// Client code reads this list: importing content-pages instead ships the backtest and the source ledger to every page.
export const GUIDE_PAGES: ContentPage[] = [
  databaseGuide('what-is-coastfire', 'What is Coast FIRE?', 'How Coast FIRE lets your portfolio grow untouched to your goal.'),
  databaseGuide('what-is-leanfire', 'What is Lean FIRE?', 'Minimalist FIRE on 60% of current expenses.'),
  databaseGuide('what-is-regular-fire', 'What is Regular FIRE?', 'The baseline "25x expenses" FIRE target.'),
  databaseGuide('what-is-fatfire', 'What is Fat FIRE?', 'A more comfortable FIRE target at 150% of expenses.'),
  databaseGuide('lean-vs-fat-fire', 'Lean FIRE vs. Fat FIRE', 'Comparing the two ends of the FIRE spending spectrum.'),
  databaseGuide('coast-vs-barista-fire', 'Coast FIRE vs. Barista FIRE', 'Two ways to ease off full-time work early.'),
  databaseGuide('what-is-baristafire', 'What is Barista FIRE?', 'Part-time work covers the rest of your expenses.'),
];
