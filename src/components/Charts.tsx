import React, { useMemo, useState } from 'react';
import { ChartKind, DataRow } from '../types/internship';

const PALETTE = [
  '#2563EB', // Cobalt Blue
  '#0D9488', // Deep Teal
  '#D97706', // Warm Amber
  '#4F46E5', // Indigo
  '#DC2626', // Crimson
  '#0284C7', // Sky Slate
  '#65A30D', // Olive Green
  '#7C3AED', // Violet
];

interface ChartRendererProps {
  svgId: string;
  rows: DataRow[];
  chartKind: ChartKind;
  xField: string;
  yField?: string;
  groupField?: string;
  aggregation?: 'count' | 'avg' | 'sum';
  height?: number;
}

interface TooltipState {
  x: number;
  y: number;
  title: string;
  detail: string;
}

function formatNum(val: number): string {
  if (Math.abs(val) >= 1000) {
    return val.toLocaleString('en-IN', { maximumFractionDigits: 1 });
  }
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
}

function truncateLabel(label: string, maxLen = 18): string {
  if (label.length <= maxLen) return label;
  return `${label.slice(0, maxLen - 1)}…`;
}

export const ChartRenderer: React.FC<ChartRendererProps> = ({
  svgId,
  rows,
  chartKind,
  xField,
  yField,
  groupField,
  aggregation = 'count',
  height = 310,
}) => {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const aggregated = useMemo(() => {
    const map = new Map<string, { count: number; sum: number; validY: number }>();
    rows.forEach((row) => {
      const rawKey = row[xField];
      if (rawKey === undefined || rawKey === null || rawKey === '') return;
      const key = String(rawKey);
      const current = map.get(key) ?? { count: 0, sum: 0, validY: 0 };
      current.count += 1;
      if (yField && row[yField] !== undefined && row[yField] !== '') {
        const n = Number(row[yField]);
        if (!Number.isNaN(n)) {
          current.sum += n;
          current.validY += 1;
        }
      }
      map.set(key, current);
    });

    const items = Array.from(map.entries()).map(([label, stats]) => {
      let value = stats.count;
      if (aggregation === 'sum' && yField) value = stats.sum;
      if (aggregation === 'avg' && yField) value = stats.validY > 0 ? stats.sum / stats.validY : 0;
      return {
        label,
        value,
        count: stats.count,
      };
    });

    items.sort((a, b) => b.value - a.value);
    return items.slice(0, 12);
  }, [rows, xField, yField, aggregation]);

  const histogramData = useMemo(() => {
    if (chartKind !== 'histogram') return null;
    const nums = rows
      .map((r) => Number(r[xField]))
      .filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return null;

    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = max - min || 1;
    const binCount = Math.min(8, Math.max(5, Math.ceil(Math.sqrt(nums.length))));
    const step = span / binCount;

    const bins = Array.from({ length: binCount }, (_, idx) => {
      const start = min + idx * step;
      const end = start + step;
      return {
        label: `${formatNum(start)}–${formatNum(end)}`,
        start,
        end,
        count: 0,
      };
    });

    nums.forEach((n) => {
      let idx = Math.floor((n - min) / step);
      if (idx >= binCount) idx = binCount - 1;
      if (idx < 0) idx = 0;
      bins[idx].count += 1;
    });

    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    return { bins, min, max, mean, total: nums.length };
  }, [rows, xField, chartKind]);

  const scatterData = useMemo(() => {
    if (chartKind !== 'scatter' || !yField) return null;
    const points = rows
      .map((r, i) => {
        const xv = Number(r[xField]);
        const yv = Number(r[yField]);
        if (Number.isNaN(xv) || Number.isNaN(yv)) return null;
        const group = groupField && r[groupField] !== undefined ? String(r[groupField]) : 'All';
        const label =
          (r.Restaurant_Name && String(r.Restaurant_Name)) ||
          (r.Avenue && `${r.Avenue} (Age ${r.age ?? ''})`) ||
          `Record #${i + 1}`;
        return { x: xv, y: yv, group, label };
      })
      .filter((p): p is { x: number; y: number; group: string; label: string } => p !== null);

    if (points.length === 0) return null;

    const groups = Array.from(new Set(points.map((p) => p.group)));
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    return {
      points,
      groups,
      minX,
      maxX: maxX === minX ? minX + 1 : maxX,
      minY,
      maxY: maxY === minY ? minY + 1 : maxY,
    };
  }, [rows, xField, yField, groupField, chartKind]);

  const matrixData = useMemo(() => {
    if (chartKind !== 'matrix') return null;
    const colField = groupField || xField;
    const rowSet = new Set<string>();
    const colSet = new Set<string>();
    const counts = new Map<string, number>();

    rows.forEach((r) => {
      const rv = r[xField];
      const cv = r[colField];
      if (rv === undefined || rv === '' || cv === undefined || cv === '') return;
      const rs = String(rv);
      const cs = String(cv);
      rowSet.add(rs);
      colSet.add(cs);
      const k = `${rs}|||${cs}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });

    const rowKeys = Array.from(rowSet).slice(0, 7);
    const colKeys = Array.from(colSet).slice(0, 6);
    let maxCell = 1;
    rowKeys.forEach((rk) => {
      colKeys.forEach((ck) => {
        const val = counts.get(`${rk}|||${ck}`) ?? 0;
        if (val > maxCell) maxCell = val;
      });
    });

    return { rowKeys, colKeys, counts, maxCell, colField };
  }, [rows, xField, groupField, chartKind]);

  if (rows.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
        No matching records for the active filter.
      </div>
    );
  }

  const width = 640;

  return (
    <div className="relative w-full select-none" onMouseLeave={() => setTooltip(null)}>
      {chartKind === 'horizontal-bar' && (
        <svg
          id={svgId}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Horizontal bar chart of ${xField}`}
        >
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
          {(() => {
            const padLeft = 148;
            const padRight = 72;
            const padTop = 20;
            const padBottom = 28;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;
            const maxVal = Math.max(...aggregated.map((d) => d.value), 1);
            const total = aggregated.reduce((acc, d) => acc + d.count, 0) || 1;
            const barStep = plotH / Math.max(aggregated.length, 1);
            const barH = Math.min(26, barStep * 0.65);

            return (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const xPos = padLeft + plotW * t;
                  return (
                    <g key={t}>
                      <line x1={xPos} y1={padTop} x2={xPos} y2={height - padBottom} stroke="#e2e8f0" strokeWidth="1" />
                      <text
                        x={xPos}
                        y={height - 10}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(maxVal * t)}
                      </text>
                    </g>
                  );
                })}
                {aggregated.map((item, idx) => {
                  const yCenter = padTop + idx * barStep + barStep / 2;
                  const barW = Math.max(3, (item.value / maxVal) * plotW);
                  const pct = ((item.count / total) * 100).toFixed(1);
                  return (
                    <g
                      key={item.label}
                      className="cursor-pointer"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                        if (!rect) return;
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          title: item.label,
                          detail: `${formatNum(item.value)} (${pct}% of records)`,
                        });
                      }}
                    >
                      <text
                        x={padLeft - 10}
                        y={yCenter + 4}
                        textAnchor="end"
                        fill="#334155"
                        fontSize="11.5"
                        fontWeight="500"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {truncateLabel(item.label, 20)}
                      </text>
                      <rect
                        x={padLeft}
                        y={yCenter - barH / 2}
                        width={barW}
                        height={barH}
                        rx="3"
                        fill={idx === 0 ? '#2563EB' : '#3B82F6'}
                        opacity={idx === 0 ? 1 : 0.82}
                      />
                      <text
                        x={padLeft + barW + 8}
                        y={yCenter + 4}
                        fill="#0f172a"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(item.value)} ({pct}%)
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
      )}

      {chartKind === 'bar' && (
        <svg
          id={svgId}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Bar chart of ${xField}`}
        >
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
          {(() => {
            const padLeft = 54;
            const padRight = 24;
            const padTop = 24;
            const padBottom = 64;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;
            const maxVal = Math.max(...aggregated.map((d) => d.value), 1) * 1.1;
            const colStep = plotW / Math.max(aggregated.length, 1);
            const barW = Math.min(44, colStep * 0.62);

            return (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = padTop + plotH * (1 - t);
                  return (
                    <g key={t}>
                      <line x1={padLeft} y1={yPos} x2={width - padRight} y2={yPos} stroke="#e2e8f0" strokeWidth="1" />
                      <text
                        x={padLeft - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        fill="#64748b"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(maxVal * t)}
                      </text>
                    </g>
                  );
                })}
                {aggregated.map((item, idx) => {
                  const xCenter = padLeft + idx * colStep + colStep / 2;
                  const barH = Math.max(2, (item.value / maxVal) * plotH);
                  const yTop = padTop + plotH - barH;
                  return (
                    <g
                      key={item.label}
                      className="cursor-pointer"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                        if (!rect) return;
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          title: item.label,
                          detail: `${aggregation === 'avg' ? 'Avg' : 'Count'}: ${formatNum(item.value)} (n=${item.count})`,
                        });
                      }}
                    >
                      <rect
                        x={xCenter - barW / 2}
                        y={yTop}
                        width={barW}
                        height={barH}
                        rx="3"
                        fill={PALETTE[idx % PALETTE.length]}
                        opacity="0.9"
                      />
                      <text
                        x={xCenter}
                        y={yTop - 6}
                        textAnchor="middle"
                        fill="#0f172a"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(item.value)}
                      </text>
                      <text
                        x={xCenter}
                        y={height - padBottom + 16}
                        textAnchor="end"
                        transform={`rotate(-22 ${xCenter} ${height - padBottom + 16})`}
                        fill="#334155"
                        fontSize="10.5"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {truncateLabel(item.label, 16)}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
      )}

      {chartKind === 'donut' && (
        <svg
          id={svgId}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Donut chart of ${xField}`}
        >
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
          {(() => {
            const cx = 195;
            const cy = height / 2;
            const rOuter = 104;
            const rInner = 62;
            const total = aggregated.reduce((acc, d) => acc + d.value, 0) || 1;
            let cumulativeAngle = -Math.PI / 2;

            const polarToCartesian = (r: number, angle: number) => ({
              x: cx + r * Math.cos(angle),
              y: cy + r * Math.sin(angle),
            });

            return (
              <>
                {aggregated.map((item, idx) => {
                  const sliceAngle = (item.value / total) * Math.PI * 2;
                  const startAngle = cumulativeAngle;
                  const endAngle = cumulativeAngle + sliceAngle;
                  cumulativeAngle = endAngle;

                  const largeArc = sliceAngle > Math.PI ? 1 : 0;
                  const p1 = polarToCartesian(rOuter, startAngle);
                  const p2 = polarToCartesian(rOuter, endAngle - 0.015);
                  const p3 = polarToCartesian(rInner, endAngle - 0.015);
                  const p4 = polarToCartesian(rInner, startAngle);

                  const pathData =
                    aggregated.length === 1
                      ? `M ${cx} ${cy - rOuter} A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${cy - rOuter} Z M ${cx} ${cy - rInner} A ${rInner} ${rInner} 0 1 0 ${cx - 0.01} ${cy - rInner} Z`
                      : `M ${p1.x} ${p1.y} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x} ${p4.y} Z`;

                  const pct = ((item.value / total) * 100).toFixed(1);
                  const color = PALETTE[idx % PALETTE.length];

                  return (
                    <g
                      key={item.label}
                      className="cursor-pointer"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                        if (!rect) return;
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          title: item.label,
                          detail: `${formatNum(item.value)} records (${pct}%)`,
                        });
                      }}
                    >
                      <path d={pathData} fill={color} />
                    </g>
                  );
                })}
                <text
                  x={cx}
                  y={cy - 4}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="24"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatNum(total)}
                </text>
                <text
                  x={cx}
                  y={cy + 16}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="11"
                  fontFamily="DM Sans, sans-serif"
                >
                  Total Records
                </text>

                {/* Legend */}
                {aggregated.slice(0, 8).map((item, idx) => {
                  const ly = 48 + idx * 28;
                  const pct = ((item.value / total) * 100).toFixed(1);
                  return (
                    <g key={item.label}>
                      <rect x={356} y={ly - 9} width={10} height={10} rx="2" fill={PALETTE[idx % PALETTE.length]} />
                      <text x={374} y={ly} fill="#1e293b" fontSize="12" fontWeight="500" fontFamily="DM Sans, sans-serif">
                        {truncateLabel(item.label, 20)}
                      </text>
                      <text
                        x={608}
                        y={ly}
                        textAnchor="end"
                        fill="#475569"
                        fontSize="11.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(item.value)} ({pct}%)
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
      )}

      {chartKind === 'histogram' && histogramData && (
        <svg
          id={svgId}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Histogram of ${xField}`}
        >
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
          {(() => {
            const padLeft = 52;
            const padRight = 24;
            const padTop = 32;
            const padBottom = 56;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;
            const maxCount = Math.max(...histogramData.bins.map((b) => b.count), 1);
            const stepW = plotW / histogramData.bins.length;
            const meanRatio =
              (histogramData.mean - histogramData.min) / (histogramData.max - histogramData.min || 1);
            const meanX = padLeft + Math.max(0, Math.min(1, meanRatio)) * plotW;

            return (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = padTop + plotH * (1 - t);
                  return (
                    <g key={t}>
                      <line x1={padLeft} y1={yPos} x2={width - padRight} y2={yPos} stroke="#e2e8f0" strokeWidth="1" />
                      <text
                        x={padLeft - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        fill="#64748b"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {Math.round(maxCount * t)}
                      </text>
                    </g>
                  );
                })}
                {histogramData.bins.map((bin, idx) => {
                  const bx = padLeft + idx * stepW + 3;
                  const bw = Math.max(8, stepW - 6);
                  const bh = (bin.count / maxCount) * plotH;
                  const by = padTop + plotH - bh;
                  return (
                    <g
                      key={bin.label}
                      className="cursor-pointer"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                        if (!rect) return;
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          title: `Range: ${bin.label}`,
                          detail: `${bin.count} records (${((bin.count / histogramData.total) * 100).toFixed(1)}%)`,
                        });
                      }}
                    >
                      <rect x={bx} y={by} width={bw} height={bh} rx="2" fill="#2563EB" opacity="0.86" />
                      <text
                        x={bx + bw / 2}
                        y={by - 5}
                        textAnchor="middle"
                        fill="#0f172a"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {bin.count}
                      </text>
                      <text
                        x={bx + bw / 2}
                        y={height - padBottom + 16}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {bin.label}
                      </text>
                    </g>
                  );
                })}
                {/* Mean Reference Line */}
                <line
                  x1={meanX}
                  y1={padTop - 8}
                  x2={meanX}
                  y2={padTop + plotH}
                  stroke="#D97706"
                  strokeWidth="1.75"
                  strokeDasharray="4 3"
                />
                <text
                  x={Math.min(width - 90, Math.max(padLeft + 40, meanX))}
                  y={18}
                  textAnchor="middle"
                  fill="#B45309"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Mean: {formatNum(histogramData.mean)}
                </text>
              </>
            );
          })()}
        </svg>
      )}

      {chartKind === 'scatter' && scatterData && (
        <svg
          id={svgId}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Scatter plot of ${xField} vs ${yField}`}
        >
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
          {(() => {
            const padLeft = 58;
            const padRight = 148;
            const padTop = 24;
            const padBottom = 46;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;

            return (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = padTop + plotH * (1 - t);
                  const xPos = padLeft + plotW * t;
                  const yVal = scatterData.minY + (scatterData.maxY - scatterData.minY) * t;
                  const xVal = scatterData.minX + (scatterData.maxX - scatterData.minX) * t;
                  return (
                    <g key={t}>
                      <line x1={padLeft} y1={yPos} x2={padLeft + plotW} y2={yPos} stroke="#e2e8f0" strokeWidth="1" />
                      <line x1={xPos} y1={padTop} x2={xPos} y2={padTop + plotH} stroke="#f1f5f9" strokeWidth="1" />
                      <text
                        x={padLeft - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        fill="#64748b"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(yVal)}
                      </text>
                      <text
                        x={xPos}
                        y={padTop + plotH + 16}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatNum(xVal)}
                      </text>
                    </g>
                  );
                })}
                <text
                  x={padLeft + plotW / 2}
                  y={height - 8}
                  textAnchor="middle"
                  fill="#334155"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="DM Sans, sans-serif"
                >
                  {xField}
                </text>
                <text
                  x={14}
                  y={padTop + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 14 ${padTop + plotH / 2})`}
                  fill="#334155"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="DM Sans, sans-serif"
                >
                  {yField}
                </text>

                {scatterData.points.map((pt, idx) => {
                  const px = padLeft + ((pt.x - scatterData.minX) / (scatterData.maxX - scatterData.minX)) * plotW;
                  const py = padTop + plotH - ((pt.y - scatterData.minY) / (scatterData.maxY - scatterData.minY)) * plotH;
                  const gIdx = scatterData.groups.indexOf(pt.group);
                  const color = PALETTE[gIdx % PALETTE.length];
                  return (
                    <circle
                      key={`${pt.label}-${idx}`}
                      cx={px}
                      cy={py}
                      r={5.5}
                      fill={color}
                      fillOpacity={0.78}
                      stroke="#ffffff"
                      strokeWidth={1.2}
                      className="cursor-pointer"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                        if (!rect) return;
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          title: `${pt.label} (${pt.group})`,
                          detail: `${xField}: ${formatNum(pt.x)} · ${yField}: ${formatNum(pt.y)}`,
                        });
                      }}
                    />
                  );
                })}

                {/* Group Legend */}
                {scatterData.groups.slice(0, 8).map((g, idx) => {
                  const ly = padTop + 12 + idx * 22;
                  return (
                    <g key={g}>
                      <circle cx={padLeft + plotW + 18} cy={ly - 4} r={4.5} fill={PALETTE[idx % PALETTE.length]} />
                      <text x={padLeft + plotW + 28} y={ly} fill="#334155" fontSize="11" fontFamily="DM Sans, sans-serif">
                        {truncateLabel(g, 15)}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
      )}

      {chartKind === 'matrix' && matrixData && (
        <svg
          id={svgId}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Cross-tabulation matrix of ${xField} vs ${matrixData.colField}`}
        >
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" />
          {(() => {
            const padLeft = 148;
            const padRight = 24;
            const padTop = 44;
            const padBottom = 20;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;
            const colW = plotW / Math.max(matrixData.colKeys.length, 1);
            const rowH = plotH / Math.max(matrixData.rowKeys.length, 1);

            return (
              <>
                {matrixData.colKeys.map((ck, cIdx) => (
                  <text
                    key={ck}
                    x={padLeft + cIdx * colW + colW / 2}
                    y={26}
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {truncateLabel(ck, 14)}
                  </text>
                ))}
                {matrixData.rowKeys.map((rk, rIdx) => (
                  <g key={rk}>
                    <text
                      x={padLeft - 10}
                      y={padTop + rIdx * rowH + rowH / 2 + 4}
                      textAnchor="end"
                      fill="#334155"
                      fontSize="11.5"
                      fontWeight="500"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {truncateLabel(rk, 19)}
                    </text>
                    {matrixData.colKeys.map((ck, cIdx) => {
                      const val = matrixData.counts.get(`${rk}|||${ck}`) ?? 0;
                      const intensity = val / matrixData.maxCell;
                      const bg =
                        val === 0
                          ? '#f8fafc'
                          : `rgba(37, 99, 235, ${(0.14 + intensity * 0.78).toFixed(2)})`;
                      const textColor = intensity > 0.55 ? '#ffffff' : '#0f172a';
                      return (
                        <g
                          key={`${rk}-${ck}`}
                          className="cursor-pointer"
                          onMouseMove={(e) => {
                            const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                            if (!rect) return;
                            setTooltip({
                              x: e.clientX - rect.left,
                              y: e.clientY - rect.top,
                              title: `${rk} × ${ck}`,
                              detail: `${val} matching records`,
                            });
                          }}
                        >
                          <rect
                            x={padLeft + cIdx * colW + 2}
                            y={padTop + rIdx * rowH + 2}
                            width={Math.max(10, colW - 4)}
                            height={Math.max(10, rowH - 4)}
                            rx="4"
                            fill={bg}
                            stroke="#e2e8f0"
                            strokeWidth="1"
                          />
                          <text
                            x={padLeft + cIdx * colW + colW / 2}
                            y={padTop + rIdx * rowH + rowH / 2 + 4}
                            textAnchor="middle"
                            fill={textColor}
                            fontSize="12"
                            fontWeight="600"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {val}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                ))}
              </>
            );
          })()}
        </svg>
      )}

      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-sm"
          style={{
            left: Math.min(tooltip.x + 12, 460),
            top: Math.max(8, tooltip.y - 44),
          }}
        >
          <div className="font-medium text-white">{tooltip.title}</div>
          <div className="font-mono text-[11px] text-slate-300 tabular-nums">{tooltip.detail}</div>
        </div>
      )}
    </div>
  );
};
