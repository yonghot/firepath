import { Cite } from '@/components/common/article-section';

export function CreditBars() {
  return (
    <>
      Income alone does not decide the federal credit. You generally get no credit if you{' '}
      <Cite id="irs-p974-post-employment">are enrolled in a job’s health plan</Cite>, or can{' '}
      <Cite id="irs-ptc-other-bars">join one that counts as affordable and covers enough (the minimum value test)</Cite>, yours or a
      family member’s, or can get Medicaid, TRICARE or <Cite id="healthcare-gov-medicare-savings-end">Medicare without a Part A premium</Cite>. You also get none if
      someone can claim you as a dependent, or if you are married and file separately (some victims of domestic abuse or abandonment are
      excepted). Being offered COBRA or a retiree plan by a former employer{' '}
      <Cite id="irs-p974-post-employment">does not rule out the credit</Cite>; enrolling in it does. From 2027 a noncitizen has to be{' '}
      <Cite id="cms-noncitizen-credit-2027">
        a green card holder, a Cuban or Haitian entrant or here under a Compact of Free Association
      </Cite>{' '}
      to get the credit, whatever the income.
    </>
  );
}
