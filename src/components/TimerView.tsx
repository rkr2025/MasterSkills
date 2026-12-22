import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import { SESSION_TYPES } from '../constants';
import { SessionType, Skill, TimerMode } from '../types';
import { formatTimerClock } from '../utils/analytics';

interface TimerViewProps {
  skills: Skill[];
  defaultSkillId: string | null;
  onSaveTimerSession: (payload: {
    skillId: string;
    durationMinutes: number;
    type: SessionType;
    subSkill?: string;
  }) => void;
  zenMode: boolean;
  onToggleZenMode: (value: boolean) => void;
}

const MODE_PRESETS: Record<TimerMode, { label: string; seconds: number; isCountdown: boolean }> = {
  stopwatch: { label: 'Stopwatch', seconds: 0, isCountdown: false },
  pomodoro: { label: 'Pomodoro 25m', seconds: 25 * 60, isCountdown: true },
  deep: { label: 'Deep Work 50m', seconds: 50 * 60, isCountdown: true },
  custom: { label: 'Custom', seconds: 45 * 60, isCountdown: true },
};

export const TimerView: React.FC<TimerViewProps> = ({
  skills,
  defaultSkillId,
  onSaveTimerSession,
  zenMode,
  onToggleZenMode,
}) => {
  const [skillId, setSkillId] = useState<string>(defaultSkillId ?? skills[0]?.id ?? '');
  const [mode, setMode] = useState<TimerMode>('deep');
  const [customMinutes, setCustomMinutes] = useState<string>('45');
  const [sessionType, setSessionType] = useState<SessionType>('flow');
  const [subSkill, setSubSkill] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedBanner, setCompletedBanner] = useState(false);

  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (defaultSkillId && skills.some((s) => s.id === defaultSkillId)) {
      setSkillId(defaultSkillId);
    }
  }, [defaultSkillId, skills]);

  const targetSeconds =
    mode === 'custom'
      ? Math.max(60, (Number(customMinutes) || 1) * 60)
      : MODE_PRESETS[mode].seconds;

  const isCountdown = MODE_PRESETS[mode].isCountdown;
  const displaySeconds = isCountdown
    ? Math.max(0, targetSeconds - elapsedSeconds)
    : elapsedSeconds;

  const activeSkill = skills.find((s) => s.id === skillId) ?? skills[0];
  const accent = activeSkill?.accent ?? '#D4A03E';

  useEffect(() => {
    if (running) {
      intervalRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          if (isCountdown && next >= targetSeconds) {
            setRunning(false);
            setCompletedBanner(true);
            return targetSeconds;
          }
          return next;
        });
      }, 1000);
    } else if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
    };
  }, [running, isCountdown, targetSeconds]);

  const handleToggleRun = useCallback(() => {
    setCompletedBanner(false);
    if (isCountdown && elapsedSeconds >= targetSeconds) {
      setElapsedSeconds(0);
    }
    setRunning((r) => !r);
  }, [isCountdown, elapsedSeconds, targetSeconds]);

  // Keyboard shortcut: Space toggles start/pause while on Timer view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRun();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleRun]);

  const handleModeChange = (nextMode: TimerMode) => {
    setRunning(false);
    setElapsedSeconds(0);
    setCompletedBanner(false);
    setMode(nextMode);
  };

  const handleReset = () => {
    setRunning(false);
    setElapsedSeconds(0);
    setCompletedBanner(false);
  };

  const handleSave = () => {
    if (!activeSkill) return;
    setRunning(false);
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    onSaveTimerSession({
      skillId: activeSkill.id,
      durationMinutes: mins,
      type: sessionType,
      subSkill: subSkill.trim() || undefined,
    });
    setElapsedSeconds(0);
    setCompletedBanner(false);
    onToggleZenMode(false);
  };

  const ringSize = zenMode ? 340 : 284;
  const r = ringSize * 0.42;
  const circ = 2 * Math.PI * r;
  const progress = isCountdown
    ? Math.min(1, elapsedSeconds / Math.max(1, targetSeconds))
    : (elapsedSeconds % 3600) / 3600;
  const dashOffset = circ * (1 - progress);

  const timerBody = (
    <div
      className={`flex flex-col items-center justify-center ${
        zenMode
          ? 'fixed inset-0 z-50 bg-[#0B0C0E] text-[#F5F2EB] p-6'
          : 'rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6 sm:p-10'
      }`}
    >
      {zenMode && (
        <button
          type="button"
          onClick={() => onToggleZenMode(false)}
          className="absolute top-6 right-6 inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-white/[0.14] text-neutral-300 hover:bg-white/[0.08] transition-colors"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          Exit Zen
        </button>
      )}

      {!zenMode && (
        <div className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-white/[0.05] mb-8">
          {(Object.keys(MODE_PRESETS) as TimerMode[]).map((m) => (
            <button
              type="button"
              key={m}
              onClick={() => handleModeChange(m)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === m
                  ? 'bg-white dark:bg-[#1D2129] text-[#181816] dark:text-[#F5F2EB] shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-[#181816] dark:hover:text-white'
              }`}
            >
              {MODE_PRESETS[m].label}
            </button>
          ))}
        </div>
      )}

      {mode === 'custom' && !running && !zenMode && (
        <div className="flex items-center gap-2 mb-6 text-xs text-neutral-600 dark:text-neutral-300">
          <span>Minutes:</span>
          <input
            type="number"
            min={1}
            max={480}
            value={customMinutes}
            onChange={(e) => {
              setCustomMinutes(e.target.value);
              setElapsedSeconds(0);
            }}
            className="w-20 px-2.5 py-1.5 font-mono tabular-nums rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA]"
          />
        </div>
      )}

      {zenMode && activeSkill && (
        <p className="text-xs tracking-wide text-neutral-400 mb-4">
          {activeSkill.name}
          {subSkill ? ` · ${subSkill}` : ''}
        </p>
      )}

      {/* Chronometer dial */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: ringSize, height: ringSize }}
      >
        <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={zenMode ? 0.12 : 0.1}
            strokeWidth={10}
            className={zenMode ? 'text-white' : 'text-neutral-900 dark:text-white'}
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={r}
            fill="none"
            stroke={accent}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
            style={{ transition: 'stroke-dashoffset 500ms linear' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`font-mono font-semibold tabular-nums tracking-tight ${
              zenMode ? 'text-5xl text-[#F5F2EB]' : 'text-4xl sm:text-[2.6rem] text-[#181816] dark:text-[#F5F2EB]'
            }`}
          >
            {formatTimerClock(displaySeconds)}
          </span>
          <span className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
            {completedBanner
              ? 'Session target complete'
              : running
                ? 'In focus · press Space to pause'
                : elapsedSeconds > 0
                  ? `${Math.max(1, Math.round(elapsedSeconds / 60))}m elapsed`
                  : isCountdown
                    ? 'Ready to begin'
                    : 'Count-up session'}
          </span>
        </div>
      </div>

      {/* Transport Controls */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleToggleRun}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C6922E] text-[#0B0C0E] hover:bg-[#DFA947] text-sm font-semibold transition-colors whitespace-nowrap"
        >
          {running ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              {elapsedSeconds > 0 ? 'Resume' : 'Start focus'}
            </>
          )}
        </button>

        {elapsedSeconds > 0 && (
          <>
            <button
              type="button"
              onClick={handleSave}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                zenMode
                  ? 'border-white/[0.16] text-[#F5F2EB] hover:bg-white/[0.08]'
                  : 'border-neutral-300 dark:border-white/[0.14] text-[#181816] dark:text-[#F1EFEA] hover:bg-neutral-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Check className="w-4 h-4" />
              Save session
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset timer"
              className={`p-3 rounded-lg border transition-colors ${
                zenMode
                  ? 'border-white/[0.14] text-neutral-300 hover:bg-white/[0.08]'
                  : 'border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}

        {!zenMode && (
          <button
            type="button"
            onClick={() => onToggleZenMode(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-lg border border-neutral-200 dark:border-white/[0.1] text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Zen view
          </button>
        )}
      </div>
    </div>
  );

  if (skills.length === 0) {
    return (
      <div className="py-16 text-center rounded-xl border border-dashed border-neutral-300 dark:border-white/[0.12]">
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Add a skill first to attach your live focus timer sessions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {!zenMode && (
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#181816] dark:text-[#F5F2EB]">
            Focus timer
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Run a stopwatch, Pomodoro, or deep-work block and save straight to your skill log.
          </p>
        </div>
      )}

      {timerBody}

      {!zenMode && (
        <section className="rounded-xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-6">
          <h2 className="text-sm font-semibold text-[#181816] dark:text-[#F5F2EB] mb-4">
            Session setup
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">Skill</span>
              <select
                value={skillId}
                onChange={(e) => {
                  setSkillId(e.target.value);
                  setSubSkill('');
                }}
                className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA]"
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Practice type
              </span>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as SessionType)}
                className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA]"
              >
                {SESSION_TYPES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Focus area (optional)
              </span>
              <input
                type="text"
                list="timer-subskills"
                value={subSkill}
                onChange={(e) => setSubSkill(e.target.value)}
                placeholder="e.g., Scales or Profiling"
                className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-white/[0.12] bg-white dark:bg-[#0E1014] text-[#181816] dark:text-[#F1EFEA] placeholder:text-neutral-400"
              />
              <datalist id="timer-subskills">
                {activeSkill?.subSkills.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>
          </div>
        </section>
      )}
    </div>
  );
};
