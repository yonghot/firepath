import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS = [
  {
    q: 'What is FIRE (Financial Independence, Retire Early)?',
    a: 'FIRE is saving and investing so that your investment returns can cover your living expenses before a traditional retirement age.',
  },
  {
    q: 'What are the different types of FIRE?',
    a: 'FIREPath compares five types. Lean FIRE plans for 60% of current expenses, Regular FIRE for 100% and Fat FIRE for 150%. Coast FIRE means having enough invested that growth alone reaches the Regular target by retirement. Barista FIRE plans for part-time work to cover half of expenses and the portfolio the other half.',
  },
  {
    q: 'How is the FIRE number calculated?',
    a: 'Your FIRE number is based on a Safe Withdrawal Rate (default 4%). Divide your annual expenses by your SWR to get the portfolio size needed. For example, if you spend $40,000/year with a 4% SWR, you need $1,000,000. Lean, Regular, Fat and Barista FIRE each use a different share of your expenses. Coast FIRE starts from the Regular target.',
  },
  {
    q: 'What is the 4% rule?',
    a: 'The 4% rule is a guideline of withdrawing 4% of your portfolio in the first year of retirement, then raising that dollar amount with inflation each year. It turns into a target of 25 times yearly expenses. FIREPath uses 4% as its default safe withdrawal rate and lets you change it.',
  },
  {
    q: 'How accurate is the FIRE calculator?',
    a: 'FIREPath uses real return rates (adjusted for inflation) and year-by-year compounding for projections. While no calculator can predict the future, the model gives estimates from the inputs you enter. It assumes constant returns, inflation, and savings, and does not model market volatility, taxes, or sequence-of-returns risk, so treat the results as estimates rather than predictions.',
  },
  {
    q: 'Can I save my calculations?',
    a: 'Your inputs stay in your own browser and are not sent to a server. The calculator keeps your latest inputs in your browser\'s local storage so you can pick up where you left off on the same device, and the footer link "Clear my saved calculator data" erases them. To keep or share a scenario, agree to the terms and use Copy link or Share. The link carries your inputs after a # sign, so anyone who has it can see your exact scenario. The address in your browser bar does not carry them.',
  },
] as const;

interface FAQSectionProps {
  /**
   * Page-specific Q&A pairs (부속M K01 — entity-level FAQ content per
   * calculator page). Defaults to the site-wide FIRE FAQ (home page,
   * unchanged behavior) when omitted, so every existing call site keeps
   * rendering exactly what it did before this prop was added.
   */
  items?: readonly FaqItem[];
  /** Override the section heading (default: "Frequently Asked Questions"). */
  title?: string;
  /** Distinguishes multiple FAQ sections' accordion `value` keys on one page. */
  idPrefix?: string;
  className?: string;
}

export function FAQSection({
  items = FAQ_ITEMS,
  title = 'Frequently Asked Questions',
  idPrefix = 'faq',
  className,
}: FAQSectionProps = {}) {
  return (
    <section data-visit-section="faq" className={className}>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <Accordion keepMounted className="mt-2 max-w-read">
        {items.map((item, i) => (
          <AccordionItem key={i} value={`${idPrefix}-${i}`}>
            <AccordionTrigger className="min-h-12 items-center text-left text-base font-medium">
              {item.q}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-base">
              <p>{item.a}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

// 부속P CODE-02 — FAQPage JSON-LD is deprecated for SERP display in 2026 and
// is intentionally NOT emitted anywhere in this codebase. FAQSection above
// still renders the same Q&A as on-page H2/H3 text, which remains valuable
// for GEO (AI-answer extraction) even without the schema wrapper. A
// faqJsonLd() builder previously existed here and was removed rather than
// left unused, so `grep -r FAQPage src` has nothing to find — see
// src/components/common/__tests__/faq-section.test.ts (부속P CODE-02
// regression guard) for the enforcement.
