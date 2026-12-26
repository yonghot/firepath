import { Cite } from '@/components/common/article-section';

export function IncomeThatCounts() {
  return (
    <>
      IRA and 401(k) withdrawals <Cite id="healthcare-gov-withdrawals-income">generally count as income</Cite>, and so do{' '}
      <Cite id="irs-roth-conversion-taxable">Roth conversions</Cite>,{' '}
      <Cite id="healthcare-gov-income-kinds">capital gains, dividends, interest (tax-exempt too) and all Social Security benefits</Cite>,
      taxed or not. Qualified withdrawals from a Roth account <Cite id="healthcare-gov-roth-income">do not count</Cite>.
    </>
  );
}
