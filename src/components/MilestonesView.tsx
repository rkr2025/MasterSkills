import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppState, Session, Skill } from '../types';
import {
  computeAchievements,
  formatHours,
  getScaledTiers,
  getTotalHoursForSkill,
} from '../utils/analytics';
import { exportSessionsAsCSV, exportStateAsJSON } from '../utils/storage';

interface MilestonesViewProps {
  state: AppState;
  skills: Skill[];
  sessions: Session[];
  activeSkillId: string | null;
  onImportJSON: (raw: string) => void;
  onLoadSampleData: () => void;
  onRequestResetAll: () => void;
}

export const MilestonesView: React.FC<MilestonesViewProps> = ({
  state,
  skills,
  sessions,
  activeSkillId,
  onImportJSON,
  onLoadSampleData,
  onRequestResetAll,
}) => {
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    activeSkillId ?? skills[0]?.id ?? ''
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedSkill =
    skills.find((s) => s.id === selectedSkillId) ?? skills[0] ?? null;
  const skillHours = selectedSkill
    ? getTotalHoursForSkill(sessions, selectedSkill.id)
    : 0;
  const scaledTiers = useMemo(
    () => getScaledTiers(selectedSkill?.goalHours ?? 10000),
    [selectedSkill]
  );
  const achievements = useMemo(
    () => computeAchievements(skills, sessions),
    [skills, sessions]
  );
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB]">
            Milestones & backup
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Scaled mastery ranks, personal achievements, and local-first data portability.
          </p>
        </div>

        {skills.length > 0 && (
          <select
            value={selectedSkill?.id ?? ''}
            onChange={(e) => setSelectedSkillId(e.target.value)}
            aria-label="Select skill for mastery tier ladder"
            className="px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-white/[0.12] bg-white dark:bg-[#111317] text-[#181816] dark:text-[#F1EFEA]"
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.goalHours.toLocaleString()} h goal)
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Mastery Tier Ladder */}
      <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
            Mastery ladder{selectedSkill ? ` · ${selectedSkill.name}` : ''}
          </h2>
          {selectedSkill && (
            <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
              {formatHours(skillHours, 1)} / {selectedSkill.goalHours.toLocaleString()} h logged
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {scaledTiers.map(({ tier, minHours, maxHours }) => {
            const reached = skillHours >= minHours;
            const isCurrent =
              reached && (maxHours === null || skillHours < maxHours);
            const hoursLeft = Math.max(0, minHours - skillHours);
            return (
              <div
                key={tier.id}
                className={`rounded-lg border p-4 transition-colors ${
                  isCurrent
                    ? 'border-[#C6922E]/70 bg-[#C6922E]/[0.07]'
                    : reached
                      ? 'border-neutral-300/80 dark:border-white/[0.12] bg-neutral-50 dark:bg-white/[0.03]'
                      : 'border-neutral-200 dark:border-white/[0.06] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#181816] dark:text-[#F1EFEA]">
                    {tier.name}
                  </span>
                  {reached ? (
                    <CheckCircle2 className="w-4 h-4 text-[#A3731D] dark:text-[#DFA947] shrink-0" />
                  ) : (
                    <span className="font-mono text-[10px] tabular-nums text-neutral-500 dark:text-neutral-400">
                      -{formatHours(hoursLeft, 0)} h
                    </span>
                  )}
                </div>
                <p className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 mt-1">
                  {minHours.toLocaleString()} h
                  {maxHours !== null ? ` – ${maxHours.toLocaleString()} h` : '+'}
                </p>
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 mt-2.5">
                  {tier.summary}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements */}
      <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
            Achievements
          </h2>
          <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
            {unlockedCount} of {achievements.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-lg border p-4 ${
                ach.unlocked
                  ? 'border-[#C6922E]/45 bg-[#C6922E]/[0.05]'
                  : 'border-neutral-200 dark:border-white/[0.07]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#181816] dark:text-[#F1EFEA]">
                  {ach.title}
                </h3>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap ${
                    ach.unlocked
                      ? 'text-[#8B6215] dark:text-[#DFA947]'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {ach.unlocked ? 'Unlocked' : 'In progress'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {ach.description}
              </p>
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400 mb-1">
                  <span>{ach.currentValue}</span>
                  <span>{ach.targetValue}</span>
                </div>
                <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(ach.progress > 0 ? 3 : 0, ach.progress * 100)}%`,
                      backgroundColor: ach.unlocked ? '#D4A03E' : '#737884',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Data Portability & Backup */}
      <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6 no-print">
        <h2 className="font-display text-xl font-semibold text-[#181816] dark:text-[#F5F2EB]">
          Data portability & storage
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-2xl">
          All skills and sessions stay privately in your browser&apos;s local storage so
          this app runs cleanly on GitHub Pages with no backend required. Export a JSON
          backup anytime to move between devices.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportStateAsJSON(state)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 dark:border-white/[0.14] text-[#181816] dark:text-[#F1EFEA] hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <Download className="w-4 h-4" />
            Backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 dark:border-white/[0.14] text-[#181816] dark:text-[#F1EFEA] hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <Upload className="w-4 h-4" />
            Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => exportSessionsAsCSV(sessions, skills)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 dark:border-white/[0.14] text-[#181816] dark:text-[#F1EFEA] hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 dark:border-white/[0.14] text-[#181816] dark:text-[#F1EFEA] hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print summary
          </button>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Load sample data
          </button>

          <button
            type="button"
            onClick={onRequestResetAll}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#B94038]/35 text-[#B94038] dark:text-[#F28B82] hover:bg-[#B94038]/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Reset all data
          </button>
        </div>
      </section>
    </div>
  );
};
