import {
  AchievementDef,
  MasteryTier,
  MoodTag,
  SessionType,
  SkillCategory,
} from './types';

export const STORAGE_KEY = 'tenk_mastery_state_v1';
export const THEME_KEY = 'tenk_theme';

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Tech',
  'Music',
  'Creative',
  'Language',
  'Fitness',
  'Business',
  'Academic',
  'Craft',
];

export const ACCENT_SWATCHES = [
  { name: 'Burnished Gold', hex: '#D4A03E' },
  { name: 'Amber', hex: '#E0833A' },
  { name: 'Sage', hex: '#4E9A7A' },
  { name: 'Slate Blue', hex: '#5B89B8' },
  { name: 'Terracotta', hex: '#C7654E' },
  { name: 'Plum', hex: '#8F6CA8' },
  { name: 'Teal', hex: '#3D8E95' },
  { name: 'Rosewood', hex: '#B85D78' },
];

export const SESSION_TYPES: {
  id: SessionType;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}[] = [
  {
    id: 'deliberate',
    label: 'Deliberate Practice',
    shortLabel: 'Deliberate',
    color: '#D4A03E',
    description: 'Targeted drills right at the edge of your ability',
  },
  {
    id: 'flow',
    label: 'Deep Flow',
    shortLabel: 'Deep Flow',
    color: '#4E9A7A',
    description: 'Uninterrupted immersion in complex execution',
  },
  {
    id: 'project',
    label: 'Project Building',
    shortLabel: 'Project',
    color: '#5B89B8',
    description: 'Applying skill to create a tangible piece of work',
  },
  {
    id: 'study',
    label: 'Study & Theory',
    shortLabel: 'Study',
    color: '#8F6CA8',
    description: 'Reading, listening, courses, and mental models',
  },
  {
    id: 'review',
    label: 'Casual Review',
    shortLabel: 'Review',
    color: '#8C919C',
    description: 'Light rehearsal, warm-ups, or spaced repetition',
  },
];

export const MOOD_OPTIONS: { id: MoodTag; label: string }[] = [
  { id: 'inspired', label: 'Inspired' },
  { id: 'energized', label: 'Energized' },
  { id: 'steady', label: 'Steady' },
  { id: 'tired', label: 'Tired' },
];

export const GOAL_PRESETS = [100, 500, 1000, 2500, 5000, 10000];

export const MASTERY_TIERS: MasteryTier[] = [
  {
    id: 'novice',
    name: 'Novice',
    minRatio: 0,
    baselineMinHours: 0,
    baselineMaxHours: 100,
    summary: 'Building vocabulary, posture, and your daily practice habit.',
  },
  {
    id: 'apprentice',
    name: 'Apprentice',
    minRatio: 0.01,
    baselineMinHours: 100,
    baselineMaxHours: 500,
    summary: 'Core mechanics click into place with consistent deliberate drills.',
  },
  {
    id: 'practitioner',
    name: 'Practitioner',
    minRatio: 0.05,
    baselineMinHours: 500,
    baselineMaxHours: 1000,
    summary: 'Capable of producing reliable work and spotting your own errors.',
  },
  {
    id: 'skilled',
    name: 'Skilled',
    minRatio: 0.1,
    baselineMinHours: 1000,
    baselineMaxHours: 2500,
    summary: 'Strong command of fundamentals; fluency begins to emerge.',
  },
  {
    id: 'advanced',
    name: 'Advanced',
    minRatio: 0.25,
    baselineMinHours: 2500,
    baselineMaxHours: 5000,
    summary: 'Developing personal voice, speed, and nuanced problem solving.',
  },
  {
    id: 'expert',
    name: 'Expert',
    minRatio: 0.5,
    baselineMinHours: 5000,
    baselineMaxHours: 7500,
    summary: 'Deep intuition across edge cases; able to teach and mentor others.',
  },
  {
    id: 'master',
    name: 'Master',
    minRatio: 0.75,
    baselineMinHours: 7500,
    baselineMaxHours: 10000,
    summary: 'Effortless command and precision refined over thousands of sessions.',
  },
  {
    id: 'grandmaster',
    name: 'Grandmaster',
    minRatio: 1.0,
    baselineMinHours: 10000,
    baselineMaxHours: null,
    summary: 'Full 10,000-hour horizon reached. Lifelong refinement continues.',
  },
];

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first-hour',
    title: 'First Hour',
    description: 'Log your first full hour toward any skill.',
    criteriaLabel: '1 total hour',
  },
  {
    id: 'streak-7',
    title: 'Seven-Day Rhythm',
    description: 'Practice at least once every day for a full week.',
    criteriaLabel: '7-day streak',
  },
  {
    id: 'streak-30',
    title: 'Unbroken Month',
    description: 'Maintain a 30-day consecutive practice streak.',
    criteriaLabel: '30-day streak',
  },
  {
    id: 'club-100',
    title: 'Century Mark',
    description: 'Cross 100 cumulative hours across your library.',
    criteriaLabel: '100 total hours',
  },
  {
    id: 'club-1000',
    title: 'Thousand-Hour Craft',
    description: 'Log 1,000 total hours of deliberate investment.',
    criteriaLabel: '1,000 total hours',
  },
  {
    id: 'deep-week',
    title: 'Deep Focus Week',
    description: 'Complete 15 or more focused hours inside 7 days.',
    criteriaLabel: '15 hrs in a week',
  },
  {
    id: 'marathon',
    title: 'Marathon Session',
    description: 'Record a single focused block lasting 3+ hours.',
    criteriaLabel: '180 min session',
  },
  {
    id: 'early-bird',
    title: 'Early Bird',
    description: 'Complete 10 sessions starting before 8:00 AM.',
    criteriaLabel: '10 morning sessions',
  },
  {
    id: 'night-owl',
    title: 'Night Owl',
    description: 'Complete 10 sessions starting at or after 9:00 PM.',
    criteriaLabel: '10 evening sessions',
  },
  {
    id: 'polymath',
    title: 'Polymath',
    description: 'Actively log sessions across 3 or more distinct skills.',
    criteriaLabel: '3 skills practiced',
  },
  {
    id: 'deliberate-core',
    title: 'Deliberate Core',
    description: 'Log 50 hours of Deliberate Practice or Deep Flow.',
    criteriaLabel: '50 deliberate hrs',
  },
  {
    id: 'journal-keeper',
    title: 'Reflective Journal',
    description: 'Write notes on 20 separate practice sessions.',
    criteriaLabel: '20 annotated sessions',
  },
];

export const KEYBOARD_SHORTCUTS = [
  { key: 'N', action: 'Open quick hour logger' },
  { key: 'Space', action: 'Start / pause Focus Timer (in Timer view)' },
  { key: '1–6', action: 'Switch navigation views' },
  { key: 'Esc', action: 'Close modal or exit Zen Focus' },
];
