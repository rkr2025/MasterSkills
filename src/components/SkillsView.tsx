import React, { useMemo, useState } from 'react';
import { Pause, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
import { SKILL_CATEGORIES } from '../constants';
import { Session, Skill, SkillStatus } from '../types';
import {
  formatHours,
  formatRelativeDay,
  getCurrentTier,
  getPaceStatus,
  getTotalHoursForSkill,
  getWindowHours,
} from '../utils/analytics';

interface SkillsViewProps {
  skills: Skill[];
  sessions: Session[];
  activeSkillId: string | null;
  onSelectSkill: (id: string) => void;
  onCreateSkill: () => void;
  onEditSkill: (skill: Skill) => void;
  onToggleStatus: (skill: Skill) => void;
  onDeleteSkill: (skill: Skill) => void;
  onQuickAdd: (skillId: string, minutes: number) => void;
  onStartTimer: (skillId: string) => void;
}

type SortKey = 'progress' | 'hours' | 'recent' | 'name';

export const SkillsView: React.FC<SkillsViewProps> = ({
  skills,
  sessions,
  activeSkillId,
  onSelectSkill,
  onCreateSkill,
  onEditSkill,
  onToggleStatus,
  onDeleteSkill,
  onQuickAdd,
  onStartTimer,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SkillStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('hours');

  const enriched = useMemo(() => {
    return skills
      .map((skill) => {
        const skillSessions = sessions.filter((s) => s.skillId === skill.id);
        const totalHours = getTotalHoursForSkill(sessions, skill.id);
        const progress = totalHours / Math.max(1, skill.goalHours);
        const weeklyHours = getWindowHours(skillSessions, 7);
        const tier = getCurrentTier(totalHours, skill.goalHours);
        const pace = getPaceStatus(skill, sessions, totalHours);
        const latestOrganic = skillSessions.find((s) => !s.id.startsWith('seed-base-'));
        const latestTime = latestOrganic ? new Date(latestOrganic.date).getTime() : 0;
        return {
          skill,
          totalHours,
          progress,
          weeklyHours,
          tier,
          pace,
          latestOrganic,
          latestTime,
        };
      })
      .filter((item) => {
        if (statusFilter !== 'all' && item.skill.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && item.skill.category !== categoryFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const match =
            item.skill.name.toLowerCase().includes(q) ||
            item.skill.category.toLowerCase().includes(q) ||
            item.skill.subSkills.some((t) => t.toLowerCase().includes(q));
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'progress') return b.progress - a.progress;
        if (sortBy === 'hours') return b.totalHours - a.totalHours;
        if (sortBy === 'recent') return b.latestTime - a.latestTime;
        return a.skill.name.localeCompare(b.skill.name);
      });
  }, [skills, sessions, statusFilter, categoryFilter, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB]">
            Skills library
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Track unlimited crafts with custom hour targets, weekly pace goals, and focus areas.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateSkill}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add skill
        </button>
      </div>

      {/* Filters & Sort Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 pb-4 border-b border-neutral-200 dark:border-white/[0.08]">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills or focus areas"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-200/60 dark:bg-white/[0.05]">
            {(['all', 'active', 'paused', 'completed'] as const).map((st) => (
              <button
                type="button"
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium capitalize rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#1D2129] text-[#181816] dark:text-[#F5F2EB] shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-[#181816] dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-neutral-700 dark:text-neutral-200"
          >
            <option value="all">All categories</option>
            {SKILL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort skills"
            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-neutral-700 dark:text-neutral-200"
          >
            <option value="hours">Sort: Total hours</option>
            <option value="progress">Sort: Progress %</option>
            <option value="recent">Sort: Recently practiced</option>
            <option value="name">Sort: Name</option>
          </select>
        </div>
      </div>

      {/* Cards Grid */}
      {enriched.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-neutral-300 dark:border-white/[0.12]">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            No skills match your current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setCategoryFilter('all');
            }}
            className="mt-3 text-xs font-medium text-[#8B6215] dark:text-[#DFA947] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {enriched.map(({ skill, totalHours, progress, weeklyHours, tier, pace, latestOrganic }) => {
            const pct = Math.min(100, progress * 100);
            const isFocal = skill.id === activeSkillId;
            return (
              <article
                key={skill.id}
                className={`rounded-xl border p-6 bg-white dark:bg-[#111317] transition-colors flex flex-col ${
                  isFocal
                    ? 'border-[#C6922E]/60'
                    : 'border-neutral-200 dark:border-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span>{skill.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tier.current.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pace}</span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#181816] dark:text-[#F5F2EB] mt-1 truncate">
                      {skill.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectSkill(skill.id)}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isFocal
                        ? 'border-[#C6922E]/50 bg-[#C6922E]/12 text-[#8B6215] dark:text-[#F0CA7A]'
                        : 'border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    {isFocal ? 'Focused' : 'Set focal'}
                  </button>
                </div>

                {skill.description && (
                  <p className="mt-2.5 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-2">
                    {skill.description}
                  </p>
                )}

                <div className="mt-5">
                  <div className="flex items-baseline justify-between font-mono tabular-nums text-sm">
                    <span className="font-semibold text-[#181816] dark:text-[#F5F2EB]">
                      {formatHours(totalHours, totalHours >= 100 ? 0 : 1)}{' '}
                      <span className="font-normal text-xs text-neutral-500 dark:text-neutral-400">
                        / {skill.goalHours.toLocaleString()} h
                      </span>
                    </span>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">
                      {pct.toFixed(pct >= 10 ? 1 : 2)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-neutral-200 dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(1.5, pct)}%`,
                        backgroundColor: skill.accent,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="font-mono tabular-nums">
                      This week: {formatHours(weeklyHours, 1)} / {skill.weeklyTargetHours} h
                    </span>
                    <span>
                      {latestOrganic
                        ? `Last practiced ${formatRelativeDay(latestOrganic.date)}`
                        : 'Not logged yet'}
                    </span>
                  </div>
                </div>

                {skill.subSkills.length > 0 && (
                  <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {skill.subSkills.join(' · ')}
                  </p>
                )}

                <div className="mt-auto pt-5 border-t border-neutral-200 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onQuickAdd(skill.id, 60)}
                      className="px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-neutral-100 dark:bg-white/[0.06] text-neutral-700 dark:text-neutral-200 hover:bg-[#C6922E]/20 transition-colors"
                    >
                      +1h
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartTimer(skill.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-white/[0.1] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Timer
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(skill)}
                      title={skill.status === 'paused' ? 'Resume skill' : 'Pause skill'}
                      aria-label={skill.status === 'paused' ? 'Resume skill' : 'Pause skill'}
                      className="p-2 rounded-lg text-neutral-500 hover:text-[#181816] dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                    >
                      {skill.status === 'paused' ? (
                        <Play className="w-4 h-4" />
                      ) : (
                        <Pause className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditSkill(skill)}
                      title="Edit skill"
                      aria-label="Edit skill"
                      className="p-2 rounded-lg text-neutral-500 hover:text-[#181816] dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(skill)}
                      title="Delete skill"
                      aria-label="Delete skill"
                      className="p-2 rounded-lg text-neutral-500 hover:text-[#B94038] dark:text-neutral-400 dark:hover:text-[#F28B82] hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
