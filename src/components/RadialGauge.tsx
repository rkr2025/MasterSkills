import React, { useEffect, useState } from 'react';
import { formatHours } from '../utils/analytics';

interface RadialGaugeProps {
  hours: number;
  goalHours: number;
  tierName: string;
  accent: string;
  nextTierName: string | null;
  hoursToNext: number;
  size?: number;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  hours,
  goalHours,
  tierName,
  accent,
  nextTierName,
  hoursToNext,
  size = 300,
}) => {
  const ratio = Math.min(1, Math.max(0, goalHours > 0 ? hours / goalHours : 0));
  const [animatedRatio, setAnimatedRatio] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimatedRatio(ratio));
    return () => cancelAnimationFrame(id);
  }, [ratio]);

  const cx = size / 2;
  const cy = size / 2;
  const outerTickR = size * 0.47;
  const innerTickR = size * 0.445;
  const majorTickR = size * 0.43;
  const trackR = size * 0.39;
  const strokeWidth = Math.max(10, size * 0.04);
  const circumference = 2 * Math.PI * trackR;
  const dashOffset = circumference * (1 - animatedRatio);

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const r1 = isMajor ? majorTickR : innerTickR;
    const r2 = outerTickR;
    const tickRatio = i / 60;
    return {
      i,
      x1: cx + Math.cos(angle) * r1,
      y1: cy + Math.sin(angle) * r1,
      x2: cx + Math.cos(angle) * r2,
      y2: cy + Math.sin(angle) * r2,
      isMajor,
      active: tickRatio <= animatedRatio,
    };
  });

  const percent = (ratio * 100).toFixed(ratio >= 0.1 ? 1 : 2);
  const gradId = `gauge-grad-${accent.replace('#', '')}`;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${formatHours(hours, 1)} of ${goalHours.toLocaleString()} hours complete (${percent}%), tier ${tierName}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent} stopOpacity="1" />
            <stop offset="100%" stopColor="#F0CA7A" stopOpacity="0.95" />
          </linearGradient>
          <filter id="gauge-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Chronometer outer ticks */}
        {ticks.map((t) => (
          <line
            key={t.i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.active ? accent : 'currentColor'}
            strokeOpacity={t.active ? (t.isMajor ? 0.95 : 0.6) : t.isMajor ? 0.25 : 0.1}
            strokeWidth={t.isMajor ? 1.5 : 1}
            strokeLinecap="round"
            className="text-neutral-500 dark:text-neutral-400 transition-opacity duration-500"
          />
        ))}

        {/* Track */}
        <circle
          cx={cx}
          cy={cy}
          r={trackR}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth={strokeWidth}
          className="text-neutral-900 dark:text-white"
        />

        {/* Subtle inner hairline ring */}
        <circle
          cx={cx}
          cy={cy}
          r={trackR - strokeWidth - 8}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.07"
          strokeWidth="1"
          className="text-neutral-900 dark:text-white"
        />

        {/* Progress arc */}
        <circle
          cx={cx}
          cy={cy}
          r={trackR}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
          filter="url(#gauge-glow)"
          style={{
            transition: 'stroke-dashoffset 750ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>

      {/* Center readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
        <span className="text-xs font-medium tracking-wide text-neutral-500 dark:text-neutral-400">
          {tierName}
        </span>
        <span className="font-display text-5xl leading-none font-semibold tracking-tight tabular-nums text-[#181816] dark:text-[#F5F2EB] mt-1.5">
          {hours >= 1000
            ? Math.round(hours).toLocaleString()
            : formatHours(hours, hours >= 100 ? 0 : 1)}
        </span>
        <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 mt-2">
          of {goalHours.toLocaleString()} h · {percent}%
        </span>
        {nextTierName ? (
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-3 leading-snug max-w-[155px]">
            <span className="font-mono tabular-nums text-[#181816] dark:text-[#EAE6DC]">
              {formatHours(hoursToNext, hoursToNext >= 10 ? 0 : 1)} h
            </span>{' '}
            to {nextTierName}
          </span>
        ) : (
          <span className="text-[11px] font-medium mt-3" style={{ color: accent }}>
            Horizon reached
          </span>
        )}
      </div>
    </div>
  );
};
