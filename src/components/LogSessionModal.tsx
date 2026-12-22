import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { MOOD_OPTIONS, SESSION_TYPES } from '../constants';
import { MoodTag, Session, SessionType, Skill } from '../types';

interface LogSessionModalProps {
  open: boolean;
  skills: Skill[];
  defaultSkillId: string | null;
  editingSession?: Session | null;
  presetMinutes?: number | null;
  presetType?: SessionType;
  presetSubSkill?: string;
  onSave: (data: {
    id?: string;
    skillId: string;
    durationMinutes: number;
    date: string;
    type: SessionType;
    subSkill?: string;
    focusRating?: 1 | 2 | 3 | 4 | 5;
    mood?: MoodTag;
    notes?: string;
  }) => void;
  onClose: () => void;
}

function toDateTimeLocalValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

export const LogSessionModal: React.FC<LogSessionModalProps> = ({
  open,
  skills,
  defaultSkillId,
  editingSession,
  presetMinutes,
  presetType,
  presetSubSkill,
  onSave,
  onClose,
}) => {
  const [skillId, setSkillId] = useState<string>('');
  const [hours, setHours] = useState<string>('1');
  const [minutes, setMinutes] = useState<string>('0');
  const [decimalHours, setDecimalHours] = useState<string>('1');
  const [dateTime, setDateTime] = useState<string>(toDateTimeLocalValue());
  const [type, setType] = useState<SessionType>('deliberate');
  const [subSkill, setSubSkill] = useState<string>('');
  const [focusRating, setFocusRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [mood, setMood] = useState<MoodTag | ''>('steady');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSession) {
      setSkillId(editingSession.skillId);
      const h = Math.floor(editingSession.durationMinutes / 60);
      const m = editingSession.durationMinutes % 60;
      setHours(String(h));
      setMinutes(String(m));
      setDecimalHours((editingSession.durationMinutes / 60).toFixed(2).replace(/\.?0+$/, ''));
      setDateTime(toDateTimeLocalValue(editingSession.date));
      setType(editingSession.type);
      setSubSkill(editingSession.subSkill ?? '');
      setFocusRating(editingSession.focusRating ?? 4);
      setMood(editingSession.mood ?? 'steady');
      setNotes(editingSession.notes ?? '');
    } else {
      const initialMins = presetMinutes && presetMinutes > 0 ? Math.round(presetMinutes) : 60;
      const h = Math.floor(initialMins / 60);
      const m = initialMins % 60;
      setSkillId(defaultSkillId ?? skills[0]?.id ?? '');
      setHours(String(h));
      setMinutes(String(m));
      setDecimalHours((initialMins / 60).toFixed(2).replace(/\.?0+$/, ''));
      setDateTime(toDateTimeLocalValue());
      setType(presetType ?? 'deliberate');
      setSubSkill(presetSubSkill ?? '');
      setFocusRating(4);
      setMood('steady');
      setNotes('');
    }
  }, [open, editingSession, defaultSkillId, presetMinutes, presetType, presetSubSkill, skills]);

  if (!open) return null;

  const selectedSkill = skills.find((s) => s.id === skillId);

  const syncFromHM = (hStr: string, mStr: string) => {
    setHours(hStr);
    setMinutes(mStr);
    const h = Math.max(0, Number(hStr) || 0);
    const m = Math.max(0, Number(mStr) || 0);
    const dec = h + m / 60;
    setDecimalHours(dec > 0 ? dec.toFixed(2).replace(/\.?0+$/, '') : '0');
  };

  const syncFromDecimal = (dStr: string) => {
    setDecimalHours(dStr);
    const dec = Math.max(0, Number(dStr) || 0);
    const total = Math.round(dec * 60);
    setHours(String(Math.floor(total / 60)));
    setMinutes(String(total % 60));
  };

  const addPreset = (addMins: number) => {
    const current =
      Math.max(0, Number(hours) || 0) * 60 + Math.max(0, Number(minutes) || 0);
    const next = addMins >= 60 ? addMins : current + addMins;
    syncFromHM(String(Math.floor(next / 60)), String(next % 60));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillId) {
      setError('Please select a skill first.');
      return;
    }
    const totalMins = Math.round(
      Math.max(0, Number(hours) || 0) * 60 + Math.max(0, Number(minutes) || 0)
    );
    if (totalMins <= 0) {
      setError('Enter a duration greater than 0 minutes.');
      return;
    }
    const parsedDate = new Date(dateTime);
    const iso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    onSave({
      id: editingSession?.id,
      skillId,
      durationMinutes: totalMins,
      date: iso,
      type,
      subSkill: subSkill.trim() || undefined,
      focusRating,
      mood: mood || undefined,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-session-title"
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
              id="log-session-title"
              className="font-display text-2xl font-semibold text-[#181816] dark:text-[#F5F2EB]"
            >
              {editingSession ? 'Edit session' : 'Log practice hours'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Enter exact minutes, decimal hours, or backdated lifetime experience.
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
          {/* Skill & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Skill
              </span>
              <select
                value={skillId}
                onChange={(e) => {
                  setSkillId(e.target.value);
                  setSubSkill('');
                }}
                className="mt-1.5 w-full px-3 py-2.5 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Date & time
              </span>
              <input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="mt-1.5 w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
              />
            </label>
          </div>

          {/* Duration */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Duration
              </span>
              <div className="flex items-center gap-1">
                {[
                  { label: '+15m', mins: 15 },
                  { label: '+30m', mins: 30 },
                  { label: '1h', mins: 60 },
                  { label: '2h', mins: 120 },
                  { label: '5h', mins: 300 },
                  { label: '50h', mins: 3000 },
                ].map((p) => (
                  <button
                    type="button"
                    key={p.label}
                    onClick={() => addPreset(p.mins)}
                    className="px-2 py-1 text-[11px] font-mono tabular-nums rounded-md bg-neutral-100 dark:bg-white/[0.06] text-neutral-700 dark:text-neutral-300 hover:bg-[#D4A03E]/20 hover:text-[#181816] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-3">
              <label className="block">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Hours
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={hours}
                  onChange={(e) => syncFromHM(e.target.value, minutes)}
                  className="mt-1 w-full px-3 py-2 text-base font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Minutes
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={minutes}
                  onChange={(e) => syncFromHM(hours, e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-base font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Or decimal hrs
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={decimalHours}
                  onChange={(e) => syncFromDecimal(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-base font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
                />
              </label>
            </div>
          </div>

          {/* Session Type */}
          <div>
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Practice type
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SESSION_TYPES.map((st) => {
                const active = type === st.id;
                return (
                  <button
                    type="button"
                    key={st.id}
                    onClick={() => setType(st.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#C6922E] bg-[#C6922E]/15 text-[#8B6215] dark:text-[#F0CA7A]'
                        : 'border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    {st.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sub-skill + Focus & Mood */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Sub-skill / focus area
              </span>
              <input
                type="text"
                list="subskill-suggestions"
                value={subSkill}
                onChange={(e) => setSubSkill(e.target.value)}
                placeholder="Optional focus area"
                className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50"
              />
              <datalist id="subskill-suggestions">
                {selectedSkill?.subSkills.map((tag) => (
                  <option key={tag} value={tag} />
                ))}
              </datalist>
            </label>

            <div>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Focus quality
              </span>
              <div className="mt-1.5 flex items-center gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setFocusRating(r)}
                    className={`flex-1 py-2 text-xs font-mono tabular-nums rounded-lg border transition-colors ${
                      focusRating === r
                        ? 'border-[#C6922E] bg-[#C6922E]/20 text-[#8B6215] dark:text-[#F0CA7A] font-semibold'
                        : 'border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mood */}
          <div>
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Energy state
            </span>
            <div className="mt-1.5 flex items-center gap-1.5">
              {MOOD_OPTIONS.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setMood(m.id)}
                  className={`flex-1 py-1.5 text-xs rounded-lg border transition-colors ${
                    mood === m.id
                      ? 'border-[#C6922E] bg-[#C6922E]/15 text-[#8B6215] dark:text-[#F0CA7A] font-medium'
                      : 'border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Reflection notes
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What clicked today? What should you revisit next session?"
              className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#D4A03E]/50 resize-none"
            />
          </label>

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
            {editingSession ? 'Save changes' : 'Log session'}
          </button>
        </div>
      </form>
    </div>
  );
};
