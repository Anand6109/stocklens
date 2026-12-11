import * as React from 'react';
import {
  fetchStockChart,
  type ChartTimeframe,
  type StockChartData,
} from '@/services/chartApi';

interface CompanyPriceChartProps {
  ticker: string;
  companyName: string;
}

const TIMEFRAMES: ChartTimeframe[] = ['1D', '1W', '1M', '6M', '1Y', '5Y'];

const SVG_LEFT = 56;
const SVG_RIGHT = 884;
const SVG_TOP = 18;
const SVG_BOTTOM = 188;
const VOL_BASE_Y = 224;
const VOL_MAX_H = 28;

function formatPrice(val: number): string {
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function formatAxisPrice(val: number): string {
  if (val >= 10000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

function formatVolume(vol: number): string {
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return String(vol);
}

export function CompanyPriceChart({ ticker, companyName }: CompanyPriceChartProps) {
  const [timeframe, setTimeframe] = React.useState<ChartTimeframe>('1Y');
  const [showDma, setShowDma] = React.useState(true);
  const [chartData, setChartData] = React.useState<StockChartData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!ticker) return;
    let active = true;

    fetchStockChart(ticker, timeframe)
      .then((data) => {
        if (!active) return;
        setChartData(data);
        setError(false);
        setHoverIdx(null);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ticker, timeframe]);

  const handleTimeframeChange = (tf: ChartTimeframe) => {
    if (tf === timeframe) return;
    setLoading(true);
    setError(false);
    setTimeframe(tf);
  };

  const geometry = React.useMemo(() => {
    if (!chartData || chartData.points.length === 0) return null;
    const pts = chartData.points;
    const values = showDma
      ? pts.flatMap((p) => [p.close, p.dma])
      : pts.map((p) => p.close);

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const pad = (rawMax - rawMin) * 0.08 || rawMax * 0.02 || 1;
    const minV = Math.max(0, rawMin - pad);
    const maxV = rawMax + pad;
    const span = maxV - minV || 1;

    const w = SVG_RIGHT - SVG_LEFT;
    const h = SVG_BOTTOM - SVG_TOP;

    const coords = pts.map((p, idx) => {
      const x = pts.length === 1 ? SVG_LEFT + w / 2 : SVG_LEFT + (idx / (pts.length - 1)) * w;
      const y = SVG_BOTTOM - ((p.close - minV) / span) * h;
      const dmaY = SVG_BOTTOM - ((p.dma - minV) / span) * h;
      return { x, y, dmaY };
    });

    const lineD = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${lineD} L${coords[coords.length - 1].x.toFixed(1)},${SVG_BOTTOM} L${coords[0].x.toFixed(1)},${SVG_BOTTOM} Z`;
    const dmaD = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.dmaY.toFixed(1)}`)
      .join(' ');

    const yTicks = [0, 0.33, 0.66, 1].map((t) => ({
      y: SVG_TOP + t * h,
      label: formatAxisPrice(maxV - t * span),
    }));

    // Downsample volume bars to <= 48 crisp bars
    const step = Math.max(1, Math.ceil(pts.length / 48));
    const sampledVols: { x: number; vol: number }[] = [];
    for (let i = 0; i < pts.length; i += step) {
      sampledVols.push({ x: coords[i].x, vol: pts[i].volume });
    }
    const maxVol = Math.max(...sampledVols.map((v) => v.vol), 1);
    const barW = Math.max(3, Math.min(12, (w / sampledVols.length) * 0.65));
    const volBars = sampledVols.map((v) => {
      const bh = v.vol > 0 ? Math.max(3, (v.vol / maxVol) * VOL_MAX_H) : 2;
      return { x: v.x - barW / 2, y: VOL_BASE_Y - bh, w: barW, h: bh };
    });

    // 5 evenly spaced X-axis labels
    const labelCount = Math.min(5, pts.length);
    const xLabels: { x: number; text: string }[] = [];
    for (let i = 0; i < labelCount; i++) {
      const idx =
        labelCount === 1
          ? 0
          : Math.round((i / (labelCount - 1)) * (pts.length - 1));
      xLabels.push({ x: coords[idx].x, text: pts[idx].label });
    }

    return { coords, lineD, areaD, dmaD, yTicks, volBars, xLabels };
  }, [chartData, showDma]);

  const activePoint = React.useMemo(() => {
    if (!chartData || chartData.points.length === 0) return null;
    const idx =
      hoverIdx !== null && hoverIdx >= 0 && hoverIdx < chartData.points.length
        ? hoverIdx
        : chartData.points.length - 1;
    return {
      point: chartData.points[idx],
      coord: geometry?.coords[idx] ?? null,
    };
  }, [chartData, geometry, hoverIdx]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!chartData || chartData.points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * 900;
    const ratio = Math.max(
      0,
      Math.min(1, (svgX - SVG_LEFT) / (SVG_RIGHT - SVG_LEFT)),
    );
    const idx = Math.round(ratio * (chartData.points.length - 1));
    setHoverIdx(idx);
  };

  const isPositive = (chartData?.returnPct ?? 0) >= 0;
  const returnText = chartData
    ? `${isPositive ? '+' : ''}${chartData.returnPct.toFixed(2)}% (${chartData.timeframe})`
    : '';

  return (
    <section
      aria-label="Price and Volume Chart"
      className="my-4 rounded-xl bg-surface border border-border p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Chart Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="font-display text-base sm:text-lg font-semibold text-foreground">
            Price Chart
          </h2>
          {chartData && (
            <span
              className={`px-2.5 py-0.5 rounded-full font-mono text-xs tabular-nums ${
                isPositive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-red-500/15 text-red-400 border border-red-500/30'
              }`}
            >
              {returnText}
            </span>
          )}
          {activePoint && (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {activePoint.point.label} · Close {formatPrice(activePoint.point.close)} · Vol{' '}
              {formatVolume(activePoint.point.volume)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-background border border-border"
            role="group"
            aria-label="Chart timeframe"
          >
            {TIMEFRAMES.map((tf) => {
              const active = tf === timeframe;
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => handleTimeframeChange(tf)}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs transition-colors ${
                    active
                      ? 'bg-violet-600 text-white font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tf}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={showDma}
            onClick={() => setShowDma((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              showDma
                ? 'bg-violet-500/15 border-violet-500/50 text-violet-300'
                : 'bg-background border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            50 DMA
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="relative w-full">
        {loading ? (
          <div className="h-60 rounded-lg bg-background/60 border border-border/50 animate-pulse flex items-center justify-center text-xs text-muted-foreground">
            Loading {timeframe} chart…
          </div>
        ) : error || !geometry || !chartData ? (
          <div className="h-60 rounded-lg bg-background/60 border border-border/50 flex items-center justify-center text-xs text-muted-foreground">
            Historical price chart unavailable for {companyName}.
          </div>
        ) : (
          <svg
            viewBox="0 0 900 256"
            className="w-full h-56 sm:h-64 overflow-visible touch-none select-none"
            role="img"
            aria-label={`${companyName} ${timeframe} price history chart`}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="stocklensPriceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines & Y-Axis Labels */}
            <g className="font-mono text-[11px]" fill="#9CA3AF">
              {geometry.yTicks.map((tick) => (
                <g key={tick.label + tick.y}>
                  <line
                    x1={SVG_LEFT}
                    y1={tick.y}
                    x2={SVG_RIGHT}
                    y2={tick.y}
                    stroke="#262630"
                    strokeDasharray="3 3"
                  />
                  <text x={0} y={tick.y + 4}>
                    {tick.label}
                  </text>
                </g>
              ))}
            </g>

            {/* Volume Histogram */}
            <g fill="#2A2A34">
              {geometry.volBars.map((bar, i) => (
                <rect
                  key={i}
                  x={bar.x}
                  y={bar.y}
                  width={bar.w}
                  height={bar.h}
                  rx={1.5}
                  opacity={0.75}
                />
              ))}
            </g>

            {/* Area Fill */}
            <path d={geometry.areaD} fill="url(#stocklensPriceAreaGrad)" />

            {/* 50 DMA Line */}
            {showDma && (
              <path
                d={geometry.dmaD}
                fill="none"
                stroke="#FBBF24"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.85"
              />
            )}

            {/* Main Price Line */}
            <path
              d={geometry.lineD}
              fill="none"
              stroke="#7C3AED"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Hover Crosshair & Active Dot */}
            {activePoint?.coord && (
              <>
                {hoverIdx !== null && (
                  <line
                    x1={activePoint.coord.x}
                    y1={SVG_TOP}
                    x2={activePoint.coord.x}
                    y2={SVG_BOTTOM}
                    stroke="#52525B"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={activePoint.coord.x}
                  cy={activePoint.coord.y}
                  r={4.5}
                  fill="#D2BBFF"
                  stroke="#7C3AED"
                  strokeWidth="2"
                />
              </>
            )}

            {/* X-Axis Labels */}
            <g className="font-mono text-[11px]" fill="#9CA3AF">
              {geometry.xLabels.map((lbl, idx) => (
                <text
                  key={idx}
                  x={lbl.x}
                  y={246}
                  textAnchor={
                    idx === 0
                      ? 'start'
                      : idx === geometry.xLabels.length - 1
                        ? 'end'
                        : 'middle'
                  }
                >
                  {lbl.text}
                </text>
              ))}
            </g>
          </svg>
        )}
      </div>

      {/* OHLC Strip & Legend */}
      {chartData && (
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-muted-foreground tabular-nums">
            <span>
              Open <strong className="text-foreground font-medium">{formatPrice(chartData.ohlc.open)}</strong>
            </span>
            <span>
              High <strong className="text-foreground font-medium">{formatPrice(chartData.ohlc.high)}</strong>
            </span>
            <span>
              Low <strong className="text-foreground font-medium">{formatPrice(chartData.ohlc.low)}</strong>
            </span>
            <span>
              Prev. Close <strong className="text-foreground font-medium">{formatPrice(chartData.ohlc.prevClose)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-violet-500 inline-block" />
              <span>Close Price</span>
            </span>
            {showDma && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-amber-400 inline-block" />
                <span>50 DMA</span>
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
