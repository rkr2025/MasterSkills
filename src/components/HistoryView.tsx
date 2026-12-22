import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { SESSION_TYPES } from '../constants';
import { Session, SessionType, Skill } from '../types';
import {
  formatDuration,
  formatHours,
  formatShortDate,
} from '../utils/analytics';
import { exportSessionsAsCSV } from '../utils/storage';

interface HistoryViewProps {
  skills: Skill[];
  sessions: Session[];
  onLogSession: () => void;
  onEditSession: (session: Session) => void;
  onDeleteSession: (session: Session) => void;
}

type DateRangeKey = 'all' | '7' | '30' | '90' | '365';

export const HistoryView: React.FC<HistoryViewProps> = ({
  skills,
  sessions,
  onLogSession,
  onEditSession,
  onDeleteSession,
}) => {
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | SessionType>('all');
  const [range, setRange] = useState<DateRangeKey>('all');
  const [pageSize, setPageSize] = useState(40);

  const skillMap = useMemo(() => new Map(skills.map((s) => [s.id, s])), [skills]);
  const typeMap = useMemo(() => new Map(SESSION_TYPES.map((t) => [t.id, t])), []);

  const filtered = useMemo(() => {
    const cutoff =
      range === 'all' ? 0 : Date.now() - Number(range) * 86400000;
    const q = search.trim().toLowerCase();

    return sessions
      .filter((s) => {
        if (skillFilter !== 'all' && s.skillId !== skillFilter) return false;
        if (typeFilter !== 'all' && s.type !== typeFilter) return false;
        if (cutoff > 0 && new Date(s.date).getTime() < cutoff) return false;
        if (q) {
          const skillName = skillMap.get(s.skillId)?.name.toLowerCase() ?? '';
          const sub = (s.subSkill ?? '').toLowerCase();
          const notes = (s.notes ?? '').toLowerCase();
          if (!skillName.includes(q) && !sub.includes(q) && !notes.includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sessions, skillFilter, typeFilter, range, search, skillMap]);

  const filteredHours = useMemo(
    () => filtered.reduce((acc, s) => acc + s.durationMinutes, 0) / 60,
    [filtered]
  );

  const visible = filtered.slice(0, pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB]">
            Session log
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
            {filtered.length.toLocaleString()} {filtered.length === 1 ? 'entry' : 'entries'} ·{' '}
            <span className="font-mono text-[#181816] dark:text-[#EAE6DC]">
              {formatHours(filteredHours, filteredHours >= 100 ? 0 : 1)} h
            </span>{' '}
            total in view
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportSessionsAsCSV(filtered, skills)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-white/[0.12] text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onLogSession}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Log hours
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 pb-4 border-b border-neutral-200 dark:border-white/[0.08]">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPageSize(40);
            }}
            placeholder="Search notes, skill, or focus area"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            aria-label="Filter by skill"
            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-neutral-700 dark:text-neutral-200"
          >
            <option value="all">All skills</option>
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | SessionType)}
            aria-label="Filter by practice type"
            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-neutral-700 dark:text-neutral-200"
          >
            <option value="all">All types</option>
            {SESSION_TYPES.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            value={range}
            onChange={(e) => setRange(e.target.value as DateRangeKey)}
            aria-label="Filter by date range"
            className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] text-neutral-700 dark:text-neutral-200"
          >
            <option value="all">All time</option>
            <option value="7">Past 7 days</option>
            <option value="30">Past 30 days</option>
            <option value="90">Past 90 days</option>
            <option value="365">Past year</option>
          </select>
        </div>
      </div>

      {/* High-density table */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-neutral-300 dark:border-white/[0.12]">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            No sessions match your current filters.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-white/[0.08] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Skill</th>
                  <th className="py-3 px-4 whitespace-nowrap">Type & focus</th>
                  <th className="py-3 px-4 whitespace-nowrap">Notes</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Focus</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Duration</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70 dark:divide-white/[0.05] text-sm">
                {visible.map((session) => {
                  const skill = skillMap.get(session.skillId);
                  const typeDef = typeMap.get(session.type);
                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                        {formatShortDate(session.date)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#181816] dark:text-[#F1EFEA] whitespace-nowrap">
                        {skill?.name ?? 'Unknown'}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                        {typeDef?.shortLabel ?? session.type}
                        {session.subSkill ? ` · ${session.subSkill}` : ''}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-500 dark:text-neutral-400 max-w-[260px] truncate">
                        {session.notes ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                        {session.focusRating ? `${session.focusRating}/5` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium tabular-nums text-[#181816] dark:text-[#F1EFEA] whitespace-nowrap">
                        {formatDuration(session.durationMinutes)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditSession(session)}
                            aria-label="Edit session"
                            className="p-1.5 rounded-md text-neutral-500 hover:text-[#181816] dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(session)}
                            aria-label="Delete session"
                            className="p-1.5 rounded-md text-neutral-500 hover:text-[#B94038] dark:text-neutral-400 dark:hover:text-[#F28B82] hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filtered.length > pageSize && (
            <div className="py-3 px-4 border-t border-neutral-200 dark:border-white/[0.08] text-center">
              <button
                type="button"
                onClick={() => setPageSize((prev) => prev + 60)}
                className="text-xs font-medium text-[#8B6215] dark:text-[#DFA947] hover:underline"
              >
                Show more ({filtered.length - pageSize} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
