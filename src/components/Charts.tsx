import React, { useMemo, useState } from 'react';
import { HeatmapCell, SeriesPoint, formatHours } from '../utils/analytics';

/* -------------------------------------------------------------------------- */
/* Annual Activity Heatmap                                                     */
/* -------------------------------------------------------------------------- */

interface ActivityHeatmapProps {
  weeks: HeatmapCell[][];
  monthLabels: { index: number; label: string }[];
  accent?: string;
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  weeks,
  monthLabels,
  accent = '#D4A03E',
}) => {
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

  const cellOpacity = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 0;
    if (level === 1) return 0.28;
    if (level === 2) return 0.52;
    if (level === 3) return 0.76;
    return 1;
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 min-h-[22px]">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          {hovered ? (
            <span className="text-[#181816] dark:text-[#F1EFEA] font-medium tabular-nums">
              {hovered.date.toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
              <span className="mx-1.5 text-neutral-400">·</span>
              <span className="font-mono">{formatHours(hovered.hours, 1)} h</span>
              <span className="mx-1.5 text-neutral-400">·</span>
              {hovered.count} {hovered.count === 1 ? 'session' : 'sessions'}
            </span>
          ) : (
            <span>Hover any day to inspect hours and sessions</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className={`w-2.5 h-2.5 rounded-[2px] inline-block ${
                lvl === 0 ? 'bg-neutral-200/80 dark:bg-white/[0.06]' : ''
              }`}
              style={
                lvl > 0
                  ? {
                      backgroundColor: accent,
                      opacity: cellOpacity(lvl as 0 | 1 | 2 | 3 | 4),
                    }
                  : undefined
              }
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[680px]">
          {/* Month axis */}
          <div className="relative h-4 ml-7 mb-1">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.index}`}
                className="absolute text-[10px] font-mono text-neutral-500 dark:text-neutral-400"
                style={{ left: `${(m.index / Math.max(1, weeks.length)) * 100}%` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            {/* Weekday labels */}
            <div className="flex flex-col justify-between text-[10px] font-mono text-neutral-500 dark:text-neutral-400 py-[2px] shrink-0 w-5">
              <span>&nbsp;</span>
              <span>M</span>
              <span>&nbsp;</span>
              <span>W</span>
              <span>&nbsp;</span>
              <span>F</span>
              <span>&nbsp;</span>
            </div>

            {/* Grid */}
            <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((cell) => {
                    const isFuture = cell.date.getTime() > Date.now();
                    return (
                      <button
                        type="button"
                        key={cell.dateKey}
                        disabled={isFuture}
                        onMouseEnter={() => !isFuture && setHovered(cell)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => !isFuture && setHovered(cell)}
                        onBlur={() => setHovered(null)}
                        aria-label={`${cell.dateKey}: ${formatHours(cell.hours, 1)} hours`}
                        className={`aspect-square w-full rounded-[2px] transition-transform duration-150 ${
                          isFuture
                            ? 'opacity-0 pointer-events-none'
                            : 'hover:scale-125 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#D4A03E]'
                        } ${cell.level === 0 ? 'bg-neutral-200/80 dark:bg-white/[0.055]' : ''}`}
                        style={
                          !isFuture && cell.level > 0
                            ? { backgroundColor: accent, opacity: cellOpacity(cell.level) }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Hours Over Time Bar Chart                                                   */
/* -------------------------------------------------------------------------- */

interface TimeSeriesBarChartProps {
  data: SeriesPoint[];
  accent?: string;
}

export const TimeSeriesBarChart: React.FC<TimeSeriesBarChartProps> = ({
  data,
  accent = '#D4A03E',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = useMemo(
    () => Math.max(1, ...data.map((d) => d.hours)),
    [data]
  );

  const labelStep = data.length > 20 ? 5 : data.length > 12 ? 2 : 1;
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-4 min-h-[20px]">
        {activePoint ? (
          <div className="text-[#181816] dark:text-[#F1EFEA] font-medium tabular-nums">
            <span>{activePoint.subLabel}</span>
            <span className="mx-1.5 text-neutral-400">·</span>
            <span className="font-mono">{formatHours(activePoint.hours, 1)} h</span>
            <span className="mx-1.5 text-neutral-400">·</span>
            <span className="text-neutral-500 dark:text-neutral-400 font-normal">
              {activePoint.count} {activePoint.count === 1 ? 'session' : 'sessions'}
            </span>
          </div>
        ) : (
          <span>Peak period: <span className="font-mono tabular-nums text-[#181816] dark:text-[#EAE6DC]">{formatHours(maxVal, 1)} h</span></span>
        )}
      </div>

      <div className="relative h-52 flex items-end gap-1.5 pt-4 pb-6 border-b border-neutral-200 dark:border-white/[0.08]">
        {/* Horizontal guides */}
        {[0.25, 0.5, 0.75, 1].map((frac) => (
          <div
            key={frac}
            className="absolute left-0 right-0 border-t border-dashed border-neutral-200/70 dark:border-white/[0.06] pointer-events-none"
            style={{ bottom: `calc(1.5rem + ${frac * 82}%)` }}
          />
        ))}

        {data.map((point, idx) => {
          const pct = Math.max(0, (point.hours / maxVal) * 100);
          const isHovered = hoverIdx === idx;
          return (
            <div
              key={`${point.label}-${idx}`}
              className="relative flex-1 h-full flex flex-col items-center justify-end group"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <div
                className="w-full max-w-[34px] rounded-t-[3px] transition-all duration-300"
                style={{
                  height: point.hours > 0 ? `${Math.max(4, pct * 0.82)}%` : '2px',
                  backgroundColor:
                    point.hours > 0 ? accent : 'rgba(140,145,156,0.22)',
                  opacity: hoverIdx === null ? (point.hours > 0 ? 0.88 : 0.45) : isHovered ? 1 : 0.4,
                }}
              />
              {idx % labelStep === 0 && (
                <span className="absolute -bottom-5 text-[10px] font-mono text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                  {point.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Cumulative Progress vs Target Curve                                         */
/* -------------------------------------------------------------------------- */

interface CumulativeCurveChartProps {
  data: { label: string; actual: number; target: number }[];
  accent?: string;
}

export const CumulativeCurveChart: React.FC<CumulativeCurveChartProps> = ({
  data,
  accent = '#D4A03E',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 620;
  const height = 210;
  const pad = { top: 18, right: 16, bottom: 28, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const { minY, maxY } = useMemo(() => {
    const vals = data.flatMap((d) => [d.actual, d.target]);
    const rawMin = Math.min(...vals, 0);
    const rawMax = Math.max(...vals, 10);
    const margin = (rawMax - rawMin) * 0.12 || 10;
    return { minY: Math.max(0, Math.floor(rawMin - margin)), maxY: Math.ceil(rawMax + margin) };
  }, [data]);

  const xPos = (i: number) =>
    pad.left + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2);
  const yPos = (val: number) =>
    pad.top + innerH - ((val - minY) / Math.max(1, maxY - minY)) * innerH;

  const actualPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i)} ${yPos(d.actual)}`)
    .join(' ');
  const areaPath =
    data.length > 0
      ? `${actualPath} L ${xPos(data.length - 1)} ${pad.top + innerH} L ${xPos(0)} ${pad.top + innerH} Z`
      : '';
  const targetPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i)} ${yPos(d.target)}`)
    .join(' ');

  const yTicks = [0, 0.5, 1].map((f) => Math.round(minY + (maxY - minY) * f));
  const active = hoverIdx !== null ? data[hoverIdx] : data[data.length - 1];
  const gradId = `cum-area-${accent.replace('#', '')}`;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
        <div className="flex items-center gap-4 text-neutral-500 dark:text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: accent }} />
            Actual
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0 border-t border-dashed border-neutral-400 inline-block" />
            Target pace
          </span>
        </div>
        {active && (
          <div className="font-mono tabular-nums text-[11px] text-[#181816] dark:text-[#EAE6DC]">
            {active.label} · {active.actual.toLocaleString()} h actual · {active.target.toLocaleString()} h target
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={pad.left}
              y1={yPos(t)}
              x2={width - pad.right}
              y2={yPos(t)}
              stroke="currentColor"
              strokeOpacity="0.08"
              className="text-neutral-900 dark:text-white"
            />
            <text
              x={pad.left - 8}
              y={yPos(t) + 4}
              textAnchor="end"
              fontSize="10"
              className="fill-neutral-500 dark:fill-neutral-400 font-mono"
            >
              {t.toLocaleString()}
            </text>
          </g>
        ))}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        <path
          d={targetPath}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.38"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          className="text-neutral-500 dark:text-neutral-400"
        />
        <path
          d={actualPath}
          fill="none"
          stroke={accent}
          strokeWidth="2.25"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {data.map((d, i) => (
          <g key={d.label}>
            <text
              x={xPos(i)}
              y={height - 6}
              textAnchor="middle"
              fontSize="10"
              className="fill-neutral-500 dark:fill-neutral-400 font-mono"
            >
              {d.label}
            </text>
            {hoverIdx === i && (
              <>
                <line
                  x1={xPos(i)}
                  y1={pad.top}
                  x2={xPos(i)}
                  y2={pad.top + innerH}
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  className="text-neutral-900 dark:text-white"
                />
                <circle
                  cx={xPos(i)}
                  cy={yPos(d.actual)}
                  r="4"
                  fill={accent}
                  stroke="var(--color-obsidian-900)"
                  strokeWidth="1.5"
                />
              </>
            )}
            <rect
              x={xPos(i) - innerW / (data.length * 2)}
              y={pad.top}
              width={innerW / data.length}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Interactive Donut Distribution Chart                                        */
/* -------------------------------------------------------------------------- */

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface SkillDonutChartProps {
  slices: DonutSlice[];
}

export const SkillDonutChart: React.FC<SkillDonutChartProps> = ({ slices }) => {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const total = slices.reduce((acc, s) => acc + s.value, 0) || 1;
  const size = 188;
  const cx = size / 2;
  const cy = size / 2;
  const r = 68;
  const stroke = 20;
  const circ = 2 * Math.PI * r;

  let cumulative = 0;
  const segments = slices
    .filter((s) => s.value > 0)
    .map((s) => {
      const frac = s.value / total;
      const dashLen = frac * circ;
      const offset = -cumulative * circ;
      cumulative += frac;
      return { ...s, frac, dashLen, offset };
    });

  const active =
    hoverId !== null ? slices.find((s) => s.id === hoverId) ?? null : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth={stroke}
            className="text-neutral-900 dark:text-white"
          />
          {segments.map((seg) => (
            <circle
              key={seg.id}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoverId === seg.id ? stroke + 4 : stroke}
              strokeDasharray={`${Math.max(1, seg.dashLen - 2)} ${circ}`}
              strokeDashoffset={seg.offset}
              transform={`rotate(-90 ${cx} ${cy})`}
              opacity={hoverId === null || hoverId === seg.id ? 1 : 0.35}
              onMouseEnter={() => setHoverId(seg.id)}
              onMouseLeave={() => setHoverId(null)}
              className="transition-all duration-200 cursor-pointer"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="font-mono text-lg font-semibold tabular-nums text-[#181816] dark:text-[#F5F2EB]">
            {formatHours(active ? active.value : total, 0)} h
          </span>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[110px]">
            {active ? active.label : 'Total hours'}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {slices
          .slice()
          .sort((a, b) => b.value - a.value)
          .map((s) => {
            const pct = total > 0 ? (s.value / total) * 100 : 0;
            return (
              <button
                type="button"
                key={s.id}
                onMouseEnter={() => setHoverId(s.id)}
                onMouseLeave={() => setHoverId(null)}
                className={`w-full flex items-center justify-between gap-3 py-1.5 px-2 -mx-2 rounded-md text-left transition-colors ${
                  hoverId === s.id
                    ? 'bg-neutral-100 dark:bg-white/[0.05]'
                    : 'hover:bg-neutral-100/70 dark:hover:bg-white/[0.03]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-sm text-[#181816] dark:text-[#EAE6DC] truncate">
                    {s.label}
                  </span>
                </span>
                <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                  {formatHours(s.value, 1)} h · {pct.toFixed(0)}%
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
};
