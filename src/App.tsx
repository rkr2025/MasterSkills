import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { HistoryView } from './components/HistoryView';
import { LogSessionModal } from './components/LogSessionModal';
import { MilestonesView } from './components/MilestonesView';
import { OverviewView } from './components/OverviewView';
import { Sidebar } from './components/Sidebar';
import { SkillModal } from './components/SkillModal';
import { SkillsView } from './components/SkillsView';
import { TimerView } from './components/TimerView';
import { AppState, MoodTag, Session, SessionType, Skill, ViewId } from './types';
import {
  computeStreaks,
  formatDuration,
  getCurrentTier,
  getTotalHours,
  getTotalHoursForSkill,
} from './utils/analytics';
import { triggerMilestoneCelebration } from './utils/celebration';
import {
  createId,
  generateSampleData,
  loadInitialState,
  parseImportedJSON,
  saveState,
  saveTheme,
} from './utils/storage';

const VIEW_LABELS: Record<ViewId, string> = {
  overview: 'Overview',
  skills: 'Skills',
  timer: 'Focus Timer',
  analytics: 'Analytics',
  history: 'Session Log',
  milestones: 'Milestones',
};

const VIEW_ORDER: ViewId[] = [
  'overview',
  'skills',
  'timer',
  'analytics',
  'history',
  'milestones',
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);

  // Modals
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalSkillId, setLogModalSkillId] = useState<string | null>(null);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [presetMinutes, setPresetMinutes] = useState<number | null>(null);
  const [presetType, setPresetType] = useState<SessionType | undefined>(undefined);
  const [presetSubSkill, setPresetSubSkill] = useState<string | undefined>(undefined);

  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync theme on <html>
  useEffect(() => {
    saveTheme(state.theme);
  }, [state.theme]);

  const activeSkill = useMemo(
    () =>
      state.skills.find((s) => s.id === state.activeSkillId) ??
      state.skills[0] ??
      null,
    [state.skills, state.activeSkillId]
  );

  const totalHours = useMemo(() => getTotalHours(state.sessions), [state.sessions]);
  const streaks = useMemo(() => computeStreaks(state.sessions), [state.sessions]);

  const openLogModal = useCallback(
    (opts?: {
      skillId?: string | null;
      session?: Session | null;
      minutes?: number | null;
      type?: SessionType;
      subSkill?: string;
    }) => {
      if (state.skills.length === 0) {
        setEditingSkill(null);
        setSkillModalOpen(true);
        showToast('Create your first skill to start logging hours.');
        return;
      }
      setEditingSession(opts?.session ?? null);
      setLogModalSkillId(opts?.skillId ?? state.activeSkillId ?? state.skills[0]?.id ?? null);
      setPresetMinutes(opts?.minutes ?? null);
      setPresetType(opts?.type);
      setPresetSubSkill(opts?.subSkill);
      setLogModalOpen(true);
    },
    [state.skills, state.activeSkillId, showToast]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (confirmDialog) {
          setConfirmDialog(null);
        } else if (logModalOpen) {
          setLogModalOpen(false);
        } else if (skillModalOpen) {
          setSkillModalOpen(false);
        } else if (zenMode) {
          setZenMode(false);
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        }
        return;
      }

      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (logModalOpen || skillModalOpen || confirmDialog) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openLogModal();
        return;
      }

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < VIEW_ORDER.length && !zenMode) {
        setActiveView(VIEW_ORDER[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog, logModalOpen, skillModalOpen, zenMode, mobileMenuOpen, openLogModal]);

  const checkTierCelebration = useCallback(
    (skill: Skill, prevHours: number, nextHours: number) => {
      const before = getCurrentTier(prevHours, skill.goalHours).current.id;
      const after = getCurrentTier(nextHours, skill.goalHours).current;
      if (before !== after.id && nextHours > prevHours) {
        triggerMilestoneCelebration(skill.accent);
        showToast(`${skill.name} reached ${after.name} tier.`);
        return true;
      }
      return false;
    },
    [showToast]
  );

  const handleSaveSession = (data: {
    id?: string;
    skillId: string;
    durationMinutes: number;
    date: string;
    type: SessionType;
    subSkill?: string;
    focusRating?: 1 | 2 | 3 | 4 | 5;
    mood?: MoodTag;
    notes?: string;
  }) => {
    const skill = state.skills.find((s) => s.id === data.skillId);
    const prevHours = skill ? getTotalHoursForSkill(state.sessions, skill.id) : 0;

    setState((prev) => {
      let nextSessions: Session[];
      if (data.id) {
        nextSessions = prev.sessions.map((s) =>
          s.id === data.id
            ? {
                ...s,
                skillId: data.skillId,
                durationMinutes: data.durationMinutes,
                date: data.date,
                type: data.type,
                subSkill: data.subSkill,
                focusRating: data.focusRating,
                mood: data.mood,
                notes: data.notes,
              }
            : s
        );
      } else {
        const entry: Session = {
          id: createId('sess'),
          skillId: data.skillId,
          durationMinutes: data.durationMinutes,
          date: data.date,
          type: data.type,
          subSkill: data.subSkill,
          focusRating: data.focusRating,
          mood: data.mood,
          notes: data.notes,
        };
        nextSessions = [entry, ...prev.sessions];
      }
      return {
        ...prev,
        sessions: nextSessions,
        activeSkillId: data.skillId,
      };
    });

    if (skill && !data.id) {
      const nextHours = prevHours + data.durationMinutes / 60;
      const celebrated = checkTierCelebration(skill, prevHours, nextHours);
      if (!celebrated) {
        showToast(`Logged ${formatDuration(data.durationMinutes)} to ${skill.name}.`);
      }
    } else {
      showToast('Session updated.');
    }
  };

  const handleQuickAdd = (skillId: string, minutes: number) => {
    const skill = state.skills.find((s) => s.id === skillId);
    if (!skill) return;
    const prevHours = getTotalHoursForSkill(state.sessions, skillId);
    const entry: Session = {
      id: createId('sess'),
      skillId,
      durationMinutes: minutes,
      date: new Date().toISOString(),
      type: 'deliberate',
      focusRating: 4,
    };
    setState((prev) => ({
      ...prev,
      sessions: [entry, ...prev.sessions],
      activeSkillId: skillId,
    }));
    const celebrated = checkTierCelebration(skill, prevHours, prevHours + minutes / 60);
    if (!celebrated) {
      showToast(`Added ${formatDuration(minutes)} to ${skill.name}.`);
    }
  };

  const handleSaveSkill = (
    data: {
      id?: string;
      name: string;
      category: Skill['category'];
      accent: string;
      goalHours: number;
      weeklyTargetHours: number;
      targetDate?: string;
      status: Skill['status'];
      subSkills: string[];
      description?: string;
    },
    initialHours = 0
  ) => {
    setState((prev) => {
      if (data.id) {
        return {
          ...prev,
          skills: prev.skills.map((s) =>
            s.id === data.id ? { ...s, ...data } : s
          ),
        };
      }
      const newSkill: Skill = {
        id: createId('skill'),
        name: data.name,
        category: data.category,
        accent: data.accent,
        goalHours: data.goalHours,
        weeklyTargetHours: data.weeklyTargetHours,
        targetDate: data.targetDate,
        status: data.status,
        subSkills: data.subSkills,
        description: data.description,
        createdAt: new Date().toISOString(),
      };
      const nextSessions =
        initialHours > 0
          ? [
              {
                id: createId('base'),
                skillId: newSkill.id,
                durationMinutes: Math.round(initialHours * 60),
                date: new Date().toISOString(),
                type: 'project' as SessionType,
                notes: 'Prior hours brought forward on skill creation.',
              },
              ...prev.sessions,
            ]
          : prev.sessions;
      return {
        ...prev,
        skills: [newSkill, ...prev.skills],
        sessions: nextSessions,
        activeSkillId: newSkill.id,
      };
    });
    showToast(data.id ? `Updated ${data.name}.` : `Added ${data.name} to your library.`);
  };

  const handleDeleteSkill = (skill: Skill) => {
    setConfirmDialog({
      title: `Delete "${skill.name}"?`,
      description:
        'This will permanently remove the skill and all of its logged practice sessions from your browser storage.',
      confirmLabel: 'Delete skill',
      danger: true,
      onConfirm: () => {
        setState((prev) => {
          const skills = prev.skills.filter((s) => s.id !== skill.id);
          const sessions = prev.sessions.filter((se) => se.skillId !== skill.id);
          const activeSkillId =
            prev.activeSkillId === skill.id ? skills[0]?.id ?? null : prev.activeSkillId;
          return { ...prev, skills, sessions, activeSkillId };
        });
        setConfirmDialog(null);
        showToast(`Deleted ${skill.name}.`);
      },
    });
  };

  const handleDeleteSession = (session: Session) => {
    setConfirmDialog({
      title: 'Delete session entry?',
      description: `Remove this ${formatDuration(session.durationMinutes)} session from your log? All totals and charts will recalculate immediately.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          sessions: prev.sessions.filter((s) => s.id !== session.id),
        }));
        setConfirmDialog(null);
        showToast('Session removed.');
      },
    });
  };

  const handleToggleSkillStatus = (skill: Skill) => {
    const nextStatus = skill.status === 'paused' ? 'active' : 'paused';
    setState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skill.id ? { ...s, status: nextStatus } : s
      ),
    }));
    showToast(`${skill.name} marked as ${nextStatus}.`);
  };

  const handleImportJSON = (raw: string) => {
    const parsed = parseImportedJSON(raw);
    if (!parsed) {
      showToast('Could not import file. Make sure it is a valid TenK JSON backup.');
      return;
    }
    setConfirmDialog({
      title: 'Restore backup?',
      description: `Replace your current library with ${parsed.skills.length} skills and ${parsed.sessions.length} sessions from the backup file?`,
      confirmLabel: 'Restore backup',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          skills: parsed.skills,
          sessions: parsed.sessions,
          activeSkillId: parsed.activeSkillId,
          isSampleData: false,
        }));
        setConfirmDialog(null);
        showToast('Backup restored successfully.');
      },
    });
  };

  const handleLoadSampleData = () => {
    setConfirmDialog({
      title: 'Load sample data?',
      description:
        'This replaces your current skills and sessions with 4 example crafts and a year of sample practice history.',
      confirmLabel: 'Load sample',
      onConfirm: () => {
        const sample = generateSampleData();
        setState((prev) => ({
          ...prev,
          skills: sample.skills,
          sessions: sample.sessions,
          activeSkillId: sample.skills[0].id,
          isSampleData: true,
        }));
        setConfirmDialog(null);
        showToast('Sample data loaded.');
      },
    });
  };

  const handleClearData = () => {
    setConfirmDialog({
      title: 'Start with a clean slate?',
      description:
        'This clears all current skills and sessions from local storage so you can track only your own skills.',
      confirmLabel: 'Clear all data',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          skills: [],
          sessions: [],
          activeSkillId: null,
          isSampleData: false,
        }));
        setConfirmDialog(null);
        setActiveView('overview');
        showToast('All data cleared. Ready for your first skill.');
      },
    });
  };

  const handleStartTimer = (skillId: string) => {
    setState((prev) => ({ ...prev, activeSkillId: skillId }));
    setActiveView('timer');
  };

  return (
    <div className="min-h-screen flex bg-[#F6F5F1] dark:bg-[#0B0C0E] text-[#181816] dark:text-[#F1EFEA]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        totalHours={totalHours}
        streakDays={streaks.currentStreak}
        theme={state.theme}
        onToggleTheme={() =>
          setState((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark',
          }))
        }
        onOpenLogModal={() => openLogModal()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile top bar (stays well under 15% viewport height) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-white/[0.08] bg-[#FAF9F6]/95 dark:bg-[#0F1115]/95 backdrop-blur-sm no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 rounded-lg text-neutral-600 dark:text-neutral-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-lg font-semibold text-[#181816] dark:text-[#F5F2EB] truncate">
              {VIEW_LABELS[activeView]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => openLogModal()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C6922E] text-[#0B0C0E] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log
          </button>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9">
          {activeView === 'overview' && (
            <OverviewView
              skills={state.skills}
              sessions={state.sessions}
              activeSkill={activeSkill}
              isSampleData={state.isSampleData}
              onSelectSkill={(id) =>
                setState((prev) => ({ ...prev, activeSkillId: id }))
              }
              onQuickAdd={handleQuickAdd}
              onOpenLogModal={(skillId) => openLogModal({ skillId })}
              onOpenSkillModal={() => {
                setEditingSkill(null);
                setSkillModalOpen(true);
              }}
              onStartTimer={handleStartTimer}
              onNavigate={setActiveView}
              onClearSampleData={handleClearData}
            />
          )}

          {activeView === 'skills' && (
            <SkillsView
              skills={state.skills}
              sessions={state.sessions}
              activeSkillId={state.activeSkillId}
              onSelectSkill={(id) => {
                setState((prev) => ({ ...prev, activeSkillId: id }));
                showToast('Focused skill updated.');
              }}
              onCreateSkill={() => {
                setEditingSkill(null);
                setSkillModalOpen(true);
              }}
              onEditSkill={(skill) => {
                setEditingSkill(skill);
                setSkillModalOpen(true);
              }}
              onToggleStatus={handleToggleSkillStatus}
              onDeleteSkill={handleDeleteSkill}
              onQuickAdd={handleQuickAdd}
              onStartTimer={handleStartTimer}
            />
          )}

          {activeView === 'timer' && (
            <TimerView
              skills={state.skills}
              defaultSkillId={state.activeSkillId}
              zenMode={zenMode}
              onToggleZenMode={setZenMode}
              onSaveTimerSession={({ skillId, durationMinutes, type, subSkill }) =>
                openLogModal({ skillId, minutes: durationMinutes, type, subSkill })
              }
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              skills={state.skills}
              sessions={state.sessions}
              activeSkillId={state.activeSkillId}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              skills={state.skills}
              sessions={state.sessions}
              onLogSession={() => openLogModal()}
              onEditSession={(session) =>
                openLogModal({ skillId: session.skillId, session })
              }
              onDeleteSession={handleDeleteSession}
            />
          )}

          {activeView === 'milestones' && (
            <MilestonesView
              state={state}
              skills={state.skills}
              sessions={state.sessions}
              activeSkillId={state.activeSkillId}
              onImportJSON={handleImportJSON}
              onLoadSampleData={handleLoadSampleData}
              onRequestResetAll={handleClearData}
            />
          )}
        </main>

        <footer className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 border-t border-neutral-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400 no-print">
          <span>TenK · Local-first mastery tracking</span>
          <span>Shortcuts: N log · Space timer · 1–6 views</span>
        </footer>
      </div>

      {/* Modals */}
      <LogSessionModal
        open={logModalOpen}
        skills={state.skills}
        defaultSkillId={logModalSkillId}
        editingSession={editingSession}
        presetMinutes={presetMinutes}
        presetType={presetType}
        presetSubSkill={presetSubSkill}
        onSave={handleSaveSession}
        onClose={() => setLogModalOpen(false)}
      />

      <SkillModal
        open={skillModalOpen}
        editingSkill={editingSkill}
        onSave={handleSaveSkill}
        onClose={() => setSkillModalOpen(false)}
      />

      <ConfirmDialog
        open={confirmDialog !== null}
        title={confirmDialog?.title ?? ''}
        description={confirmDialog?.description ?? ''}
        confirmLabel={confirmDialog?.confirmLabel}
        danger={confirmDialog?.danger}
        onConfirm={() => confirmDialog?.onConfirm()}
        onCancel={() => setConfirmDialog(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border border-neutral-200 dark:border-white/[0.12] bg-white dark:bg-[#191D24] text-sm text-[#181816] dark:text-[#F5F2EB] shadow-xl no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
