import { apiUrl } from '@/lib/api';

export type ChartTimeframe = '1D' | '1W' | '1M' | '6M' | '1Y' | '5Y';

export interface ChartPoint {
  label: string;
  close: number;
  volume: number;
  dma: number;
}

export interface StockChartData {
  ticker: string;
  timeframe: ChartTimeframe;
  returnPct: number;
  ohlc: {
    open: number;
    high: number;
    low: number;
    prevClose: number;
  };
  points: ChartPoint[];
}

export async function fetchStockChart(
  ticker: string,
  timeframe: ChartTimeframe,
): Promise<StockChartData> {
  const res = await fetch(
    apiUrl(`/api/chart?ticker=${encodeURIComponent(ticker)}&range=${timeframe}`),
  );
  if (!res.ok) {
    throw new Error(`Chart unavailable (HTTP ${res.status})`);
  }
  return (await res.json()) as StockChartData;
}
