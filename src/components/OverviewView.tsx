import React, { useMemo } from 'react';
import { ArrowRight, Play, Plus } from 'lucide-react';
import { SESSION_TYPES } from '../constants';
import { Session, Skill, ViewId } from '../types';
import {
  buildAnnualHeatmap,
  computeStreaks,
  formatDuration,
  formatHours,
  formatRelativeDay,
  getCurrentTier,
  getPaceStats,
  getPaceStatus,
  getTotalHours,
  getTotalHoursForSkill,
  getWindowHours,
  projectCompletion,
} from '../utils/analytics';
import { ActivityHeatmap } from './Charts';
import { RadialGauge } from './RadialGauge';

interface OverviewViewProps {
  skills: Skill[];
  sessions: Session[];
  activeSkill: Skill | null;
  isSampleData: boolean;
  onSelectSkill: (skillId: string) => void;
  onQuickAdd: (skillId: string, minutes: number) => void;
  onOpenLogModal: (skillId?: string) => void;
  onOpenSkillModal: () => void;
  onStartTimer: (skillId: string) => void;
  onNavigate: (view: ViewId) => void;
  onClearSampleData: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  skills,
  sessions,
  activeSkill,
  isSampleData,
  onSelectSkill,
  onQuickAdd,
  onOpenLogModal,
  onOpenSkillModal,
  onStartTimer,
  onNavigate,
  onClearSampleData,
}) => {
  const globalTotal = useMemo(() => getTotalHours(sessions), [sessions]);
  const globalStreaks = useMemo(() => computeStreaks(sessions), [sessions]);
  const globalPace = useMemo(() => getPaceStats(sessions), [sessions]);

  const activeSessions = useMemo(
    () => (activeSkill ? sessions.filter((s) => s.skillId === activeSkill.id) : []),
    [sessions, activeSkill]
  );
  const activeHours = useMemo(
    () => (activeSkill ? getTotalHoursForSkill(sessions, activeSkill.id) : 0),
    [sessions, activeSkill]
  );
  const activePace = useMemo(() => getPaceStats(activeSessions), [activeSessions]);
  const tierInfo = useMemo(
    () =>
      activeSkill
        ? getCurrentTier(activeHours, activeSkill.goalHours)
        : getCurrentTier(0, 10000),
    [activeHours, activeSkill]
  );
  const remainingHours = activeSkill
    ? Math.max(0, activeSkill.goalHours - activeHours)
    : 0;
  const projection = useMemo(
    () =>
      projectCompletion(
        remainingHours,
        activePace.pace30DayPerDay > 0
          ? activePace.pace30DayPerDay
          : activeSkill && activeSkill.weeklyTargetHours > 0
            ? activeSkill.weeklyTargetHours / 7
            : 0
      ),
    [remainingHours, activePace.pace30DayPerDay, activeSkill]
  );
  const weeklyActual = useMemo(
    () => (activeSkill ? getWindowHours(activeSessions, 7) : 0),
    [activeSessions, activeSkill]
  );
  const heatmap = useMemo(() => buildAnnualHeatmap(sessions), [sessions]);

  const skillMap = useMemo(
    () => new Map(skills.map((s) => [s.id, s])),
    [skills]
  );
  const sessionTypeMap = useMemo(
    () => new Map(SESSION_TYPES.map((t) => [t.id, t])),
    []
  );

  const recentSessions = useMemo(
    () =>
      sessions
        .filter((s) => !s.id.startsWith('seed-base-'))
        .slice(0, 6),
    [sessions]
  );

  if (skills.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB]">
          Begin your 10,000-hour craft
        </h1>
        <p className="mt-4 text-base text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto leading-relaxed">
          Add the first skill you want to master. You can set a classic 10,000-hour
          horizon or any custom goal, log past hours already invested, and track
          every session locally in your browser.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenSkillModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add your first skill
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Subtle sample-data notice */}
      {isSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-neutral-200 dark:border-white/[0.08] bg-neutral-100/70 dark:bg-white/[0.03] text-xs text-neutral-600 dark:text-neutral-300 no-print">
          <span>
            Showing example skills and a year of practice history so you can explore
            every view right away.
          </span>
          <button
            type="button"
            onClick={onClearSampleData}
            className="font-medium text-[#8B6215] dark:text-[#DFA947] hover:underline whitespace-nowrap shrink-0"
          >
            Start with a clean slate
          </button>
        </div>
      )}

      {/* Hero Split: Focal Radial Mastery Gauge + Active Skill Details */}
      {activeSkill && (
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6 md:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-8 lg:gap-12 items-center">
            <div className="flex justify-center">
              <RadialGauge
                hours={activeHours}
                goalHours={activeSkill.goalHours}
                tierName={tierInfo.current.name}
                accent={activeSkill.accent}
                nextTierName={tierInfo.nextTier?.name ?? null}
                hoursToNext={tierInfo.hoursToNext}
                size={296}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span>{activeSkill.category}</span>
                <span aria-hidden="true">·</span>
                <span>{getPaceStatus(activeSkill, sessions, activeHours)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatHours(weeklyActual, 1)} / {activeSkill.weeklyTargetHours} h this week
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-[2.75rem] leading-[1.1] font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB] mt-2">
                {activeSkill.name}
              </h1>

              {activeSkill.description && (
                <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400 max-w-2xl">
                  {activeSkill.description}
                </p>
              )}

              {/* Subtle tier progress rail */}
              <div className="mt-6 max-w-xl">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-neutral-600 dark:text-neutral-300 font-medium">
                    {tierInfo.nextTier
                      ? `${tierInfo.current.name} to ${tierInfo.nextTier.name}`
                      : 'Grandmaster tier achieved'}
                  </span>
                  <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {Math.round(tierInfo.tierProgress * 100)}% of tier
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max(2, tierInfo.tierProgress * 100)}%`,
                      backgroundColor: activeSkill.accent,
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                  Projected completion:{' '}
                  <span className="font-mono tabular-nums text-[#181816] dark:text-[#EAE6DC]">
                    {projection.label}
                  </span>
                  {projection.date && (
                    <>
                      {' '}
                      · <span className="font-mono tabular-nums">{projection.yearsText}</span> remaining
                    </>
                  )}
                </p>
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenLogModal(activeSkill.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Log hours
                </button>
                <button
                  type="button"
                  onClick={() => onStartTimer(activeSkill.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-white/[0.14] text-[#181816] dark:text-[#F1EFEA] hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Start timer
                </button>

                <div className="flex items-center gap-1.5 sm:ml-2 pl-0 sm:pl-3 sm:border-l border-neutral-200 dark:border-white/[0.1]">
                  {[
                    { label: '+15m', mins: 15 },
                    { label: '+30m', mins: 30 },
                    { label: '+1h', mins: 60 },
                    { label: '+2h', mins: 120 },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => onQuickAdd(activeSkill.id, q.mins)}
                      className="px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg bg-neutral-100 dark:bg-white/[0.05] text-neutral-700 dark:text-neutral-300 hover:bg-[#C6922E]/20 hover:text-[#181816] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Full-width 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-neutral-200 dark:border-white/[0.08] divide-y lg:divide-y-0 lg:divide-x divide-neutral-200 dark:divide-white/[0.08]">
        {[
          {
            label: 'Total lifetime hours',
            value: `${formatHours(globalTotal, globalTotal >= 100 ? 0 : 1)} h`,
            sub: `${skills.length} tracked ${skills.length === 1 ? 'skill' : 'skills'}`,
          },
          {
            label: 'Active streak',
            value: `${globalStreaks.currentStreak} days`,
            sub: `Longest: ${globalStreaks.longestStreak} days`,
          },
          {
            label: 'Last 30 days',
            value: `${formatHours(globalPace.hoursLast30Days, 1)} h`,
            sub: `${formatHours(globalPace.pace30DayPerDay, 2)} h / day avg`,
          },
          {
            label: 'Remaining on active',
            value: `${formatHours(remainingHours, remainingHours >= 100 ? 0 : 1)} h`,
            sub: `${globalPace.totalSessions.toLocaleString()} sessions logged`,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="py-5 px-4 sm:px-6 first:pl-1 lg:first:pl-2">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{kpi.label}</p>
            <p className="font-mono text-2xl sm:text-[1.7rem] font-semibold tabular-nums text-[#181816] dark:text-[#F5F2EB] mt-1">
              {kpi.value}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
              {kpi.sub}
            </p>
          </div>
        ))}
      </section>

      {/* Quick Skill Switcher */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
            Your skills
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#A3731D] dark:hover:text-[#DFA947] transition-colors"
          >
            Manage all
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {skills.map((skill) => {
            const hrs = getTotalHoursForSkill(sessions, skill.id);
            const pct = Math.min(100, (hrs / Math.max(1, skill.goalHours)) * 100);
            const isSelected = activeSkill?.id === skill.id;
            const pace = getPaceStatus(skill, sessions, hrs);
            const latest = sessions.find(
              (s) => s.skillId === skill.id && !s.id.startsWith('seed-base-')
            );

            return (
              <button
                type="button"
                key={skill.id}
                onClick={() => onSelectSkill(skill.id)}
                className={`text-left rounded-xl p-5 border transition-colors ${
                  isSelected
                    ? 'border-[#C6922E]/60 bg-white dark:bg-[#14171D]'
                    : 'border-neutral-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#111317] hover:border-neutral-300 dark:hover:border-white/[0.16]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <span>{skill.category}</span>
                  <span>{pace}</span>
                </div>
                <h3 className="mt-2 font-semibold text-base text-[#181816] dark:text-[#F5F2EB] truncate">
                  {skill.name}
                </h3>
                <div className="mt-3 flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-sm font-medium text-[#181816] dark:text-[#EAE6DC]">
                    {formatHours(hrs, hrs >= 100 ? 0 : 1)} h
                  </span>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    {pct.toFixed(pct >= 10 ? 1 : 2)}%
                  </span>
                </div>
                <div className="mt-2 h-1 w-full rounded-full bg-neutral-200 dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(1.5, pct)}%`, backgroundColor: skill.accent }}
                  />
                </div>
                <p className="mt-3 text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  Goal {skill.goalHours.toLocaleString()} h
                  {latest ? ` · ${formatRelativeDay(latest.date)}` : ''}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Heatmap + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_1fr] gap-6 items-start">
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
              Annual consistency
            </h2>
            <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
              {formatHours(heatmap.totalYearHours, 0)} h over past 52 weeks
            </span>
          </div>
          <ActivityHeatmap
            weeks={heatmap.weeks}
            monthLabels={heatmap.monthLabels}
            accent={activeSkill?.accent ?? '#D4A03E'}
          />
        </section>

        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
              Recent sessions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#A3731D] dark:hover:text-[#DFA947] transition-colors"
            >
              View all
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <p className="py-8 text-sm text-neutral-500 dark:text-neutral-400 text-center">
              No sessions recorded yet. Log your first block of practice to start building momentum.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200/80 dark:divide-white/[0.06]">
              {recentSessions.map((session) => {
                const skill = skillMap.get(session.skillId);
                const typeDef = sessionTypeMap.get(session.type);
                return (
                  <div
                    key={session.id}
                    className="py-3 first:pt-1 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#181816] dark:text-[#F1EFEA] truncate">
                        {skill?.name ?? 'Unknown skill'}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                        {typeDef?.shortLabel ?? session.type}
                        {session.subSkill ? ` · ${session.subSkill}` : ''}
                        {' · '}
                        {formatRelativeDay(session.date)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium tabular-nums text-[#181816] dark:text-[#EAE6DC] shrink-0 mt-0.5">
                      {formatDuration(session.durationMinutes)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
