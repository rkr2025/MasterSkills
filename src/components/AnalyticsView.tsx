import React, { useMemo, useState } from 'react';
import { Session, Skill } from '../types';
import {
  Granularity,
  buildAnnualHeatmap,
  buildCumulativeSeries,
  buildDayOfWeekStats,
  buildSessionTypeBreakdown,
  buildTimeOfDayStats,
  buildTimeSeries,
  computePersonalRecords,
  formatDuration,
  formatHours,
  getPaceStats,
  getTotalHours,
  getTotalHoursForSkill,
  projectCompletion,
} from '../utils/analytics';
import {
  ActivityHeatmap,
  CumulativeCurveChart,
  DonutSlice,
  SkillDonutChart,
  TimeSeriesBarChart,
} from './Charts';

interface AnalyticsViewProps {
  skills: Skill[];
  sessions: Session[];
  activeSkillId: string | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  Tech: '#D4A03E',
  Music: '#4E9A7A',
  Language: '#5B89B8',
  Creative: '#C7654E',
  Fitness: '#3D8E95',
  Business: '#8F6CA8',
  Academic: '#E0833A',
  Craft: '#B85D78',
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  skills,
  sessions,
  activeSkillId,
}) => {
  const [scope, setScope] = useState<string>('all');
  const [granularity, setGranularity] = useState<Granularity>('weekly');
  const [donutMode, setDonutMode] = useState<'skill' | 'category'>('skill');
  const [dailyPaceSlider, setDailyPaceSlider] = useState<number>(2);

  const selectedSkill =
    scope === 'all' ? null : skills.find((s) => s.id === scope) ?? null;

  const filteredSessions = useMemo(
    () =>
      scope === 'all'
        ? sessions
        : sessions.filter((s) => s.skillId === scope),
    [sessions, scope]
  );

  const pace = useMemo(() => getPaceStats(filteredSessions), [filteredSessions]);
  const records = useMemo(
    () => computePersonalRecords(filteredSessions),
    [filteredSessions]
  );
  const series = useMemo(
    () => buildTimeSeries(filteredSessions, granularity),
    [filteredSessions, granularity]
  );
  const weeklyTargetForScope = useMemo(() => {
    if (selectedSkill) return selectedSkill.weeklyTargetHours;
    return skills
      .filter((s) => s.status === 'active')
      .reduce((acc, s) => acc + s.weeklyTargetHours, 0);
  }, [selectedSkill, skills]);

  const cumulative = useMemo(
    () => buildCumulativeSeries(filteredSessions, weeklyTargetForScope),
    [filteredSessions, weeklyTargetForScope]
  );
  const heatmap = useMemo(
    () => buildAnnualHeatmap(filteredSessions),
    [filteredSessions]
  );
  const typeBreakdown = useMemo(
    () => buildSessionTypeBreakdown(filteredSessions),
    [filteredSessions]
  );
  const dowStats = useMemo(
    () => buildDayOfWeekStats(filteredSessions),
    [filteredSessions]
  );
  const todStats = useMemo(
    () => buildTimeOfDayStats(filteredSessions),
    [filteredSessions]
  );

  const donutSlices: DonutSlice[] = useMemo(() => {
    if (donutMode === 'skill') {
      return skills.map((s) => ({
        id: s.id,
        label: s.name,
        value: getTotalHoursForSkill(sessions, s.id),
        color: s.accent,
      }));
    }
    const map = new Map<string, number>();
    for (const s of skills) {
      const h = getTotalHoursForSkill(sessions, s.id);
      map.set(s.category, (map.get(s.category) ?? 0) + h);
    }
    return Array.from(map.entries()).map(([cat, value]) => ({
      id: cat,
      label: cat,
      value,
      color: CATEGORY_COLORS[cat] ?? '#8C919C',
    }));
  }, [donutMode, skills, sessions]);

  // What-If Simulator targets active selected skill or fallback active skill
  const simSkill =
    selectedSkill ?? skills.find((s) => s.id === activeSkillId) ?? skills[0] ?? null;
  const simHours = simSkill ? getTotalHoursForSkill(sessions, simSkill.id) : getTotalHours(sessions);
  const simRemaining = simSkill ? Math.max(0, simSkill.goalHours - simHours) : 0;
  const simProjection = projectCompletion(simRemaining, dailyPaceSlider);
  const actualProjection = projectCompletion(
    simRemaining,
    pace.pace30DayPerDay > 0 ? pace.pace30DayPerDay : 0
  );

  const accent = selectedSkill?.accent ?? '#D4A03E';
  const maxDow = Math.max(1, ...dowStats.map((d) => d.hours));
  const peakDow = dowStats.reduce((best, curr) => (curr.hours > best.hours ? curr : best), dowStats[0]);
  const maxTod = Math.max(1, ...todStats.map((d) => d.hours));
  const peakTod = todStats.reduce((best, curr) => (curr.hours > best.hours ? curr : best), todStats[0]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB]">
            Analytics
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Pace projections, consistency trends, peak focus windows, and personal records.
          </p>
        </div>

        <select
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          aria-label="Filter analytics by skill"
          className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/[0.12] bg-white dark:bg-[#111317] text-[#181816] dark:text-[#F1EFEA]"
        >
          <option value="all">All skills</option>
          {skills.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Personal Records Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 border-y border-neutral-200 dark:border-white/[0.08] divide-y xl:divide-y-0 md:divide-x divide-neutral-200 dark:divide-white/[0.08]">
        {[
          { label: '7-day pace', value: `${formatHours(pace.pace7DayPerDay, 2)} h/d` },
          { label: '30-day pace', value: `${formatHours(pace.pace30DayPerDay, 2)} h/d` },
          { label: 'Avg session', value: formatDuration(pace.avgSessionMinutes) },
          {
            label: 'Longest session',
            value: formatDuration(records.longestSessionMinutes),
          },
          { label: 'Best week', value: `${formatHours(records.bestWeekHours, 1)} h` },
          {
            label: 'Avg focus rating',
            value: pace.avgFocusRating > 0 ? `${pace.avgFocusRating.toFixed(1)} / 5` : '—',
          },
        ].map((rec) => (
          <div key={rec.label} className="py-4 px-4 first:pl-1">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{rec.label}</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-[#181816] dark:text-[#F5F2EB] mt-1">
              {rec.value}
            </p>
          </div>
        ))}
      </section>

      {/* What-If Pace Simulator */}
      {simSkill && (
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
                Projected mastery simulator
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                Explore how daily commitment shifts your finish line for{' '}
                <span className="text-[#181816] dark:text-[#EAE6DC] font-medium">
                  {simSkill.name}
                </span>{' '}
                ({formatHours(simRemaining, 0)} h remaining).
              </p>

              <div className="mt-6">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    Hypothetical pace
                  </span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#181816] dark:text-[#F5F2EB]">
                    {dailyPaceSlider.toFixed(1)} h / day · {(dailyPaceSlider * 7).toFixed(1)} h / week
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={dailyPaceSlider}
                  onChange={(e) => setDailyPaceSlider(Number(e.target.value))}
                  aria-label="Daily hours simulator slider"
                  className="w-full accent-[#C6922E] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-neutral-400 mt-1">
                  <span>0.5h</span>
                  <span>2h</span>
                  <span>4h</span>
                  <span>6h</span>
                  <span>8h</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 lg:pl-8 lg:border-l border-neutral-200 dark:border-white/[0.08]">
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Simulated finish
                </p>
                <p className="font-display text-3xl font-semibold text-[#181816] dark:text-[#F5F2EB] mt-1">
                  {simProjection.label}
                </p>
                <p className="font-mono text-xs tabular-nums text-[#8B6215] dark:text-[#DFA947] mt-1">
                  {simProjection.yearsText}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  At current 30-day pace
                </p>
                <p className="font-display text-2xl font-semibold text-neutral-700 dark:text-neutral-300 mt-1.5">
                  {actualProjection.label}
                </p>
                <p className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 mt-1">
                  {pace.pace30DayPerDay > 0
                    ? `${formatHours(pace.pace30DayPerDay, 2)} h / day`
                    : 'No recent data'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Time Series + Cumulative */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
              Hours over time
            </h2>
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-neutral-200/60 dark:bg-white/[0.05]">
              {(['daily', 'weekly', 'monthly', 'yearly'] as Granularity[]).map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setGranularity(g)}
                  className={`px-2.5 py-1 text-[11px] font-medium capitalize rounded-md transition-colors ${
                    granularity === g
                      ? 'bg-white dark:bg-[#1D2129] text-[#181816] dark:text-[#F5F2EB] shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <TimeSeriesBarChart data={series} accent={accent} />
        </section>

        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB] mb-4">
            Cumulative trajectory
          </h2>
          <CumulativeCurveChart data={cumulative} accent={accent} />
        </section>
      </div>

      {/* Distribution Donut + Practice Quality */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
              Time allocation
            </h2>
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-neutral-200/60 dark:bg-white/[0.05]">
              {(['skill', 'category'] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setDonutMode(m)}
                  className={`px-2.5 py-1 text-[11px] font-medium capitalize rounded-md transition-colors ${
                    donutMode === m
                      ? 'bg-white dark:bg-[#1D2129] text-[#181816] dark:text-[#F5F2EB] shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  By {m}
                </button>
              ))}
            </div>
          </div>
          <SkillDonutChart slices={donutSlices} />
        </section>

        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB] mb-5">
            Practice quality mix
          </h2>
          <div className="space-y-4">
            {typeBreakdown.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#181816] dark:text-[#EAE6DC]">
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {formatHours(item.hours, 1)} h · {item.percent.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-neutral-200/80 dark:bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(item.hours > 0 ? 2 : 0, item.percent)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Peak Productivity Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
              By day of week
            </h2>
            {peakDow && peakDow.hours > 0 && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Peak: <span className="text-[#181816] dark:text-[#F1EFEA] font-medium">{peakDow.label}</span>
              </span>
            )}
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-3 border-b border-neutral-200 dark:border-white/[0.08]">
            {dowStats.map((d) => {
              const hPct = Math.max(d.hours > 0 ? 6 : 2, (d.hours / maxDow) * 100);
              return (
                <div key={d.label} className="flex flex-col items-center justify-end h-full">
                  <span className="font-mono text-[10px] tabular-nums text-neutral-500 dark:text-neutral-400 mb-1">
                    {d.hours >= 10 ? Math.round(d.hours) : d.hours.toFixed(1)}
                  </span>
                  <div
                    className="w-full max-w-[36px] rounded-t-[3px] transition-all duration-300"
                    style={{
                      height: `${hPct * 0.72}%`,
                      backgroundColor:
                        d.label === peakDow?.label ? accent : 'rgba(140,145,156,0.45)',
                    }}
                  />
                  <span className="mt-2 pb-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
              By time of day
            </h2>
            {peakTod && peakTod.hours > 0 && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Peak: <span className="text-[#181816] dark:text-[#F1EFEA] font-medium">{peakTod.label}</span>
              </span>
            )}
          </div>
          <div className="space-y-3">
            {todStats.map((slot) => (
              <div key={slot.label} className="grid grid-cols-[120px_1fr_64px] items-center gap-3 text-xs">
                <div>
                  <span className="font-medium text-[#181816] dark:text-[#EAE6DC]">
                    {slot.label}
                  </span>
                  <span className="block font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    {slot.range}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-200/80 dark:bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${slot.hours > 0 ? Math.max(3, (slot.hours / maxTod) * 100) : 0}%`,
                      backgroundColor:
                        slot.label === peakTod?.label ? accent : 'rgba(140,145,156,0.5)',
                    }}
                  />
                </div>
                <span className="text-right font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {formatHours(slot.hours, 1)} h
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Annual Heatmap */}
      <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
            Annual activity map
          </h2>
          <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
            {formatHours(heatmap.totalYearHours, 0)} h in past 52 weeks
          </span>
        </div>
        <ActivityHeatmap
          weeks={heatmap.weeks}
          monthLabels={heatmap.monthLabels}
          accent={accent}
        />
      </section>
    </div>
  );
};
