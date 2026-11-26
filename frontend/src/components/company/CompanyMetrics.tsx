import type { CompanyData } from '@/data/companies';

interface CompanyMetricsProps {
  company: CompanyData;
}

interface MetricItem {
  label: string;
  value: string;
  tooltip?: string;
  highlight?: boolean;
}

export function CompanyMetrics({ company }: CompanyMetricsProps) {
  const { metrics } = company;

  const getVal = (val?: string) => (!val || val.trim() === '' ? 'NA' : val);

  const rows: MetricItem[][] = [
    [
      { label: 'Market Cap', value: getVal(metrics?.marketCap) },
      { label: 'Current Price', value: getVal(metrics?.currentPrice) },
      { label: 'High / Low', value: getVal(metrics?.highLow) },
    ],
    [
      { label: 'Stock P/E', value: getVal(metrics?.stockPE), highlight: true },
      { label: 'Book Value', value: getVal(metrics?.bookValue), highlight: true },
      { label: 'Dividend Yield', value: getVal(metrics?.dividendYield) },
    ],
    [
      { label: 'ROCE', value: getVal(metrics?.roce) },
      { label: 'ROE', value: getVal(metrics?.roe) },
      { label: 'Face Value', value: getVal(metrics?.faceValue) },
    ],
  ];

  return (
    <section className="mt-6" aria-label="Company Key Financial Ratios">
      <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm">
        {/* Metric Grid */}
        <div className="divide-y divide-border/60">
          {rows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border/60"
            >
              {row.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between px-5 py-3.5 transition-colors duration-150 hover:bg-surface/80 ${
                    item.highlight ? 'bg-surface/40' : ''
                  }`}
                >
                  <span className="text-sm font-normal text-foreground-secondary">
                    {item.label}
                  </span>
                  <span className="font-display font-medium text-foreground text-sm tracking-tight text-right pl-3">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

