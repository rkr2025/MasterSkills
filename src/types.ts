export type SkillCategory =
  | 'Tech'
  | 'Music'
  | 'Creative'
  | 'Language'
  | 'Fitness'
  | 'Business'
  | 'Academic'
  | 'Craft';

export type SkillStatus = 'active' | 'paused' | 'completed';

export type SessionType =
  | 'deliberate'
  | 'flow'
  | 'study'
  | 'project'
  | 'review';

export type MoodTag = 'energized' | 'steady' | 'tired' | 'inspired';

export type ViewId =
  | 'overview'
  | 'skills'
  | 'timer'
  | 'analytics'
  | 'history'
  | 'milestones';

export type ThemeMode = 'dark' | 'light';

export type TimerMode = 'stopwatch' | 'pomodoro' | 'deep' | 'custom';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  accent: string;
  goalHours: number;
  weeklyTargetHours: number;
  targetDate?: string; // YYYY-MM-DD
  status: SkillStatus;
  subSkills: string[];
  description?: string;
  createdAt: string; // ISO string
}

export interface Session {
  id: string;
  skillId: string;
  durationMinutes: number;
  date: string; // ISO timestamp (date + time of session)
  type: SessionType;
  subSkill?: string;
  focusRating?: 1 | 2 | 3 | 4 | 5;
  mood?: MoodTag;
  notes?: string;
}

export interface MasteryTier {
  id: string;
  name: string;
  minRatio: number; // 0 to 1+ relative to target hours (10,000h baseline)
  baselineMinHours: number;
  baselineMaxHours: number | null;
  summary: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
}

export interface AchievementProgress extends AchievementDef {
  unlocked: boolean;
  progress: number; // 0..1
  currentValue: string;
  targetValue: string;
}

export interface AppState {
  skills: Skill[];
  sessions: Session[];
  activeSkillId: string | null;
  isSampleData: boolean;
  theme: ThemeMode;
  version: number;
}
