import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  GOAL_PRESETS,
  SKILL_CATEGORIES,
} from '../constants';
import { Skill, SkillCategory, SkillStatus } from '../types';

interface SkillModalProps {
  open: boolean;
  editingSkill?: Skill | null;
  onSave: (
    data: {
      id?: string;
      name: string;
      category: SkillCategory;
      accent: string;
      goalHours: number;
      weeklyTargetHours: number;
      targetDate?: string;
      status: SkillStatus;
      subSkills: string[];
      description?: string;
    },
    initialHours?: number
  ) => void;
  onClose: () => void;
}

export const SkillModal: React.FC<SkillModalProps> = ({
  open,
  editingSkill,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Tech');
  const [accent, setAccent] = useState(ACCENT_SWATCHES[0].hex);
  const [goalHours, setGoalHours] = useState('10000');
  const [weeklyTargetHours, setWeeklyTargetHours] = useState('10');
  const [targetDate, setTargetDate] = useState('');
  const [status, setStatus] = useState<SkillStatus>('active');
  const [subSkillsText, setSubSkillsText] = useState('');
  const [description, setDescription] = useState('');
  const [initialHours, setInitialHours] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSkill) {
      setName(editingSkill.name);
      setCategory(editingSkill.category);
      setAccent(editingSkill.accent);
      setGoalHours(String(editingSkill.goalHours));
      setWeeklyTargetHours(String(editingSkill.weeklyTargetHours));
      setTargetDate(editingSkill.targetDate ?? '');
      setStatus(editingSkill.status);
      setSubSkillsText(editingSkill.subSkills.join(', '));
      setDescription(editingSkill.description ?? '');
      setInitialHours('0');
    } else {
      setName('');
      setCategory('Tech');
      setAccent(ACCENT_SWATCHES[0].hex);
      setGoalHours('10000');
      setWeeklyTargetHours('10');
      setTargetDate('');
      setStatus('active');
      setSubSkillsText('');
      setDescription('');
      setInitialHours('0');
    }
  }, [open, editingSkill]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Skill name is required.');
      return;
    }
    const goal = Number(goalHours);
    if (!Number.isFinite(goal) || goal <= 0) {
      setError('Target goal must be greater than 0 hours.');
      return;
    }
    const weekly = Math.max(0, Number(weeklyTargetHours) || 0);
    const subs = subSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const initHrs = !editingSkill ? Math.max(0, Number(initialHours) || 0) : 0;

    onSave(
      {
        id: editingSkill?.id,
        name: trimmed,
        category,
        accent,
        goalHours: goal,
        weeklyTargetHours: weekly,
        targetDate: targetDate || undefined,
        status,
        subSkills: subs,
        description: description.trim() || undefined,
      },
      initHrs
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-modal-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl my-auto rounded-xl border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#14171D] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-white/[0.08]">
          <div>
            <h2
              id="skill-modal-title"
              className="font-display text-2xl font-semibold text-[#181816] dark:text-[#F5F2EB]"
            >
              {editingSkill ? 'Edit skill' : 'Add a new skill'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Customize your target horizon, weekly pace, and sub-skill focus areas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 -m-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Skill name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Piano Composition"
                className="mt-1.5 w-full px-3 py-2.5 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="mt-1.5 w-full px-3 py-2.5 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Goal hours + presets */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Target goal (hours)
              </span>
              <div className="flex items-center gap-1">
                {GOAL_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setGoalHours(String(preset))}
                    className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors ${
                      Number(goalHours) === preset
                        ? 'bg-[#C6922E]/20 text-[#8B6215] dark:text-[#F0CA7A] font-medium'
                        : 'bg-neutral-100 dark:bg-white/[0.06] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-white/[0.1]'
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={goalHours}
                  onChange={(e) => setGoalHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
                />
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 block">
                  Total hours
                </span>
              </label>
              <label className="block">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={weeklyTargetHours}
                  onChange={(e) => setWeeklyTargetHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
                />
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 block">
                  Weekly target (hrs)
                </span>
              </label>
              <label className="block">
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
                />
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 block">
                  Target date (optional)
                </span>
              </label>
            </div>
          </div>

          {/* Accent & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Accent color
              </span>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                {ACCENT_SWATCHES.map((sw) => (
                  <button
                    type="button"
                    key={sw.hex}
                    onClick={() => setAccent(sw.hex)}
                    title={sw.name}
                    aria-label={sw.name}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      accent === sw.hex
                        ? 'scale-110 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#14171D] ring-[#D4A03E]'
                        : 'hover:scale-105 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Status
              </span>
              <div className="mt-2 flex items-center gap-1.5">
                {(['active', 'paused', 'completed'] as SkillStatus[]).map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setStatus(st)}
                    className={`flex-1 py-1.5 text-xs capitalize rounded-lg border transition-colors ${
                      status === st
                        ? 'border-[#C6922E] bg-[#C6922E]/15 text-[#8B6215] dark:text-[#F0CA7A] font-medium'
                        : 'border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sub-skills */}
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Sub-skills / focus areas (comma-separated)
            </span>
            <input
              type="text"
              value={subSkillsText}
              onChange={(e) => setSubSkillsText(e.target.value)}
              placeholder="Scales, Sight Reading, Ear Training, Repertoire"
              className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
            />
          </label>

          {/* Description */}
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Description / mastery vision
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does mastery look like for this craft?"
              className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50 resize-none"
            />
          </label>

          {/* Optional starting hours on creation */}
          {!editingSkill && (
            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Prior hours already invested (optional)
              </span>
              <input
                type="number"
                min={0}
                step="any"
                value={initialHours}
                onChange={(e) => setInitialHours(e.target.value)}
                className="mt-1.5 w-40 px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
              />
            </label>
          )}

          {error && (
            <p className="text-xs text-[#C7463C] dark:text-[#F28B82]">{error}</p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-neutral-200 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-white/[0.12] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] transition-colors"
          >
            {editingSkill ? 'Save changes' : 'Create skill'}
          </button>
        </div>
      </form>
    </div>
  );
};
