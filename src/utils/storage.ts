import { STORAGE_KEY, THEME_KEY } from '../constants';
import { AppState, Session, SessionType, Skill, ThemeMode } from '../types';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateSampleData(): { skills: Skill[]; sessions: Session[] } {
  const now = new Date();
  const skills: Skill[] = [
    {
      id: 'skill-systems',
      name: 'Systems Engineering',
      category: 'Tech',
      accent: '#D4A03E',
      goalHours: 10000,
      weeklyTargetHours: 14,
      targetDate: new Date(now.getFullYear() + 5, 11, 31)
        .toISOString()
        .slice(0, 10),
      status: 'active',
      subSkills: ['Rust & Memory', 'Distributed Consensus', 'Profiling', 'Architecture'],
      description: 'Low-latency backend systems, storage engines, and resilient architecture.',
      createdAt: new Date(now.getTime() - 365 * 86400000).toISOString(),
    },
    {
      id: 'skill-guitar',
      name: 'Classical Guitar',
      category: 'Music',
      accent: '#4E9A7A',
      goalHours: 10000,
      weeklyTargetHours: 7,
      targetDate: new Date(now.getFullYear() + 8, 5, 15)
        .toISOString()
        .slice(0, 10),
      status: 'active',
      subSkills: ['Repertoire', 'Arpeggio Technique', 'Sight Reading', 'Ear Training'],
      description: 'Fingerstyle tone control, Villa-Lobos etudes, and Baroque polyphony.',
      createdAt: new Date(now.getTime() - 340 * 86400000).toISOString(),
    },
    {
      id: 'skill-japanese',
      name: 'Japanese Fluency',
      category: 'Language',
      accent: '#5B89B8',
      goalHours: 2500,
      weeklyTargetHours: 6,
      targetDate: new Date(now.getFullYear() + 3, 2, 1)
        .toISOString()
        .slice(0, 10),
      status: 'active',
      subSkills: ['Kanji', 'Pitch Accent', 'Active Reading', 'Listening'],
      description: 'Working toward JLPT N1 reading comprehension and natural conversation.',
      createdAt: new Date(now.getTime() - 300 * 86400000).toISOString(),
    },
    {
      id: 'skill-sketch',
      name: 'Architectural Sketching',
      category: 'Creative',
      accent: '#C7654E',
      goalHours: 1000,
      weeklyTargetHours: 4,
      status: 'paused',
      subSkills: ['Two-Point Perspective', 'Ink Hatching', 'Watercolor Wash', 'On-Site Study'],
      description: 'Urban sketching in fountain pen and loose wash.',
      createdAt: new Date(now.getTime() - 280 * 86400000).toISOString(),
    },
  ];

  const sessions: Session[] = [];
  const rand = seededRand(10000);

  // Backdated lifetime experience foundations so progress rings look realistic & inspiring
  sessions.push(
    {
      id: 'seed-base-systems',
      skillId: 'skill-systems',
      durationMinutes: 2140 * 60,
      date: new Date(now.getTime() - 365 * 86400000).toISOString(),
      type: 'project',
      subSkill: 'Architecture',
      focusRating: 4,
      notes: 'Prior career & open-source engineering foundation brought forward.',
    },
    {
      id: 'seed-base-guitar',
      skillId: 'skill-guitar',
      durationMinutes: 640 * 60,
      date: new Date(now.getTime() - 340 * 86400000).toISOString(),
      type: 'deliberate',
      subSkill: 'Repertoire',
      focusRating: 4,
      notes: 'Prior conservatory study and daily acoustic repertoire hours.',
    },
    {
      id: 'seed-base-jp',
      skillId: 'skill-japanese',
      durationMinutes: 390 * 60,
      date: new Date(now.getTime() - 300 * 86400000).toISOString(),
      type: 'study',
      subSkill: 'Kanji',
      focusRating: 4,
      notes: 'Earlier JLPT N3 preparation and immersion hours.',
    },
    {
      id: 'seed-base-sketch',
      skillId: 'skill-sketch',
      durationMinutes: 148 * 60,
      date: new Date(now.getTime() - 280 * 86400000).toISOString(),
      type: 'flow',
      subSkill: 'Ink Hatching',
      focusRating: 5,
      notes: 'Travel sketchbooks collected over the past two years.',
    }
  );

  const notePool: Record<string, string[]> = {
    'skill-systems': [
      'Profiled lock contention on write path; cut p99 tail by replacing mutex with ring buffer.',
      'Implemented Raft leader election edge cases and chaos network partition tests.',
      'Mapped cache misses with flamegraphs and tightened struct layout for locality.',
      'Built custom WAL compaction benchmark across 4KB and 64KB segment sizes.',
      'Refactored backpressure queue to avoid burst allocations under heavy load.',
      'Reviewed zero-copy framing semantics and documented failure recovery invariants.',
    ],
    'skill-guitar': [
      'Worked Tarrega study slowly at 68 bpm; focused on silent left-hand shifts.',
      'Right-hand i-m-a tremolo evenness improved after relaxing thumb anchor.',
      'Sight-read two short Carcassi studies before isolating tricky bar-7 voicings.',
      'Practiced melodic voicing balance on Bach prelude with metronome on off-beats.',
      'Recorded a clean take and noted minor buzzing on the 3rd fret barre.',
    ],
    'skill-japanese': [
      'Read two editorial articles without dictionary look-up first, then mined 14 phrases.',
      'Shadowed natural conversation audio for pitch drop consistency on verbs.',
      'Completed daily spaced-repetition kanji deck and practiced stroke balance.',
      'Summarized podcast episode aloud to sharpen spontaneous transition markers.',
    ],
    'skill-sketch': [
      'Quick 40-minute corner elevation focusing on roof eaves and warm shadow value.',
      'Practiced crisp vanishing lines freehand before adding fine cross-hatching.',
      'Limited palette wash study using raw sienna and slate gray.',
    ],
  };

  const sessionTypes: SessionType[] = [
    'deliberate',
    'flow',
    'project',
    'study',
    'review',
  ];

  // Generate 364 days of rich practice history with guaranteed recent 12-day streak
  for (let daysAgo = 360; daysAgo >= 0; daysAgo--) {
    const day = new Date(now.getTime() - daysAgo * 86400000);
    const isRecentStreak = daysAgo <= 11;
    const isWeekend = day.getDay() === 0 || day.getDay() === 6;

    // Decide how many sessions happen on this day
    let count = 0;
    const roll = rand();
    if (isRecentStreak) {
      count = roll > 0.45 ? 2 : 1;
    } else if (roll < (isWeekend ? 0.8 : 0.72)) {
      count = roll < 0.28 ? 2 : roll < 0.08 ? 3 : 1;
    }

    for (let i = 0; i < count; i++) {
      const skillRoll = rand();
      let skill: Skill;
      if (skillRoll < 0.46) skill = skills[0];
      else if (skillRoll < 0.72) skill = skills[1];
      else if (skillRoll < 0.92) skill = skills[2];
      else skill = skills[3];

      // Pause sketching in the last 35 days to make status authentic
      if (skill.id === 'skill-sketch' && daysAgo < 35) {
        skill = skills[0];
      }

      const hourOptions =
        skill.id === 'skill-systems'
          ? [7, 9, 10, 14, 15, 16, 21]
          : skill.id === 'skill-guitar'
            ? [7, 18, 19, 20, 21]
            : skill.id === 'skill-japanese'
              ? [6, 7, 12, 22]
              : [10, 11, 15, 16];
      const hour = hourOptions[Math.floor(rand() * hourOptions.length)];
      const minute = Math.floor(rand() * 60);
      const sessionDate = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        hour,
        minute
      );

      const baseDur =
        skill.id === 'skill-systems'
          ? [60, 75, 90, 110, 120, 150, 185]
          : skill.id === 'skill-guitar'
            ? [30, 45, 50, 60, 75, 90]
            : [25, 35, 45, 60, 75];
      const durationMinutes =
        baseDur[Math.floor(rand() * baseDur.length)];

      const typeRoll = rand();
      const type: SessionType =
        typeRoll < 0.34
          ? 'deliberate'
          : typeRoll < 0.56
            ? 'flow'
            : typeRoll < 0.76
              ? 'project'
              : typeRoll < 0.91
                ? 'study'
                : 'review';

      const subSkill =
        skill.subSkills[Math.floor(rand() * skill.subSkills.length)];
      const focusRating = (
        type === 'flow' || type === 'deliberate'
          ? Math.floor(rand() * 2) + 4
          : Math.floor(rand() * 3) + 3
      ) as 1 | 2 | 3 | 4 | 5;

      const moodRoll = rand();
      const mood =
        moodRoll < 0.25
          ? 'inspired'
          : moodRoll < 0.55
            ? 'energized'
            : moodRoll < 0.88
              ? 'steady'
              : 'tired';

      const pool = notePool[skill.id];
      const notes =
        rand() < 0.42
          ? pool[Math.floor(rand() * pool.length)]
          : undefined;

      // Ensure variety in sessionTypes usage
      const safeType = sessionTypes.includes(type) ? type : 'deliberate';

      sessions.push({
        id: `seed-${daysAgo}-${i}-${Math.floor(rand() * 99999)}`,
        skillId: skill.id,
        durationMinutes,
        date: sessionDate.toISOString(),
        type: safeType,
        subSkill,
        focusRating,
        mood,
        notes,
      });
    }
  }

  sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return { skills, sessions };
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota or private mode failures
  }
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

export function loadInitialState(): AppState {
  const theme = loadTheme();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (Array.isArray(parsed.skills) && Array.isArray(parsed.sessions)) {
        const activeSkillId =
          parsed.activeSkillId &&
          parsed.skills.some((s) => s.id === parsed.activeSkillId)
            ? parsed.activeSkillId
            : parsed.skills[0]?.id ?? null;
        return {
          skills: parsed.skills,
          sessions: parsed.sessions,
          activeSkillId,
          isSampleData: Boolean(parsed.isSampleData),
          theme,
          version: 1,
        };
      }
    }
  } catch {
    // Fallback to fresh sample data
  }

  const sample = generateSampleData();
  return {
    skills: sample.skills,
    sessions: sample.sessions,
    activeSkillId: sample.skills[0].id,
    isSampleData: true,
    theme,
    version: 1,
  };
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        skills: state.skills,
        sessions: state.sessions,
        activeSkillId: state.activeSkillId,
        isSampleData: state.isSampleData,
        version: state.version,
      })
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function downloadFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStateAsJSON(state: AppState): void {
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'TenK Mastery Tracker',
      version: 1,
      skills: state.skills,
      sessions: state.sessions,
      activeSkillId: state.activeSkillId,
    },
    null,
    2
  );
  const stamp = new Date().toISOString().slice(0, 10);
  downloadFile(payload, `tenk-backup-${stamp}.json`, 'application/json');
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSessionsAsCSV(
  sessions: Session[],
  skills: Skill[],
  filename = `tenk-sessions-${new Date().toISOString().slice(0, 10)}.csv`
): void {
  const skillMap = new Map(skills.map((s) => [s.id, s.name]));
  const headers = [
    'Date',
    'Time',
    'Skill',
    'Duration (Hours)',
    'Duration (Minutes)',
    'Session Type',
    'Sub-Skill',
    'Focus Rating',
    'Mood',
    'Notes',
  ];

  const rows = sessions.map((session) => {
    const dt = new Date(session.date);
    return [
      dt.toISOString().slice(0, 10),
      dt.toTimeString().slice(0, 5),
      skillMap.get(session.skillId) ?? 'Unknown Skill',
      (session.durationMinutes / 60).toFixed(2),
      session.durationMinutes,
      session.type,
      session.subSkill ?? '',
      session.focusRating ?? '',
      session.mood ?? '',
      session.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  downloadFile([headers.join(','), ...rows].join('\n'), filename, 'text/csv;charset=utf-8;');
}

export function parseImportedJSON(raw: string): {
  skills: Skill[];
  sessions: Session[];
  activeSkillId: string | null;
} | null {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.skills) || !Array.isArray(parsed.sessions)) {
      return null;
    }
    const validSkills: Skill[] = parsed.skills.filter(
      (s: unknown): s is Skill =>
        typeof s === 'object' &&
        s !== null &&
        typeof (s as Skill).id === 'string' &&
        typeof (s as Skill).name === 'string' &&
        typeof (s as Skill).goalHours === 'number' &&
        (s as Skill).goalHours > 0
    );
    const validIds = new Set(validSkills.map((s) => s.id));
    const validSessions: Session[] = parsed.sessions.filter(
      (se: unknown): se is Session =>
        typeof se === 'object' &&
        se !== null &&
        typeof (se as Session).id === 'string' &&
        typeof (se as Session).skillId === 'string' &&
        validIds.has((se as Session).skillId) &&
        typeof (se as Session).durationMinutes === 'number' &&
        (se as Session).durationMinutes > 0 &&
        typeof (se as Session).date === 'string'
    );
    return {
      skills: validSkills,
      sessions: validSessions,
      activeSkillId:
        typeof parsed.activeSkillId === 'string' && validIds.has(parsed.activeSkillId)
          ? parsed.activeSkillId
          : validSkills[0]?.id ?? null,
    };
  } catch {
    return null;
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
