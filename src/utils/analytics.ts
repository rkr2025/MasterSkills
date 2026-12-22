import { ACHIEVEMENT_DEFS, MASTERY_TIERS, SESSION_TYPES } from '../constants';
import {
  AchievementProgress,
  MasteryTier,
  Session,
  SessionType,
  Skill,
} from '../types';

export function localDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

export function formatHours(hours: number, precision?: number): string {
  const p = precision !== undefined ? precision : hours >= 100 ? 1 : hours >= 10 ? 1 : 2;
  const rounded = Number(hours.toFixed(p));
  return rounded.toLocaleString(undefined, {
    minimumFractionDigits: p === 0 ? 0 : Math.min(1, p),
    maximumFractionDigits: p,
  });
}

export function formatHoursExact(minutes: number): string {
  const hrs = minutes / 60;
  if (hrs >= 1000) return `${hrs.toLocaleString(undefined, { maximumFractionDigits: 1 })} h`;
  if (hrs >= 10) return `${hrs.toLocaleString(undefined, { maximumFractionDigits: 1 })} h`;
  return `${hrs.toFixed(2)} h`;
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatTimerClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDay(iso: string): string {
  const key = localDateKey(iso);
  const today = new Date();
  const todayKey = localDateKey(today);
  const yest = new Date(today.getTime() - 86400000);
  if (key === todayKey) return 'Today';
  if (key === localDateKey(yest)) return 'Yesterday';
  const d = new Date(iso);
  const diffDays = Math.floor(
    (new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() -
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
      86400000
  );
  if (diffDays > 0 && diffDays < 14) return `${diffDays}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getScaledTiers(goalHours: number): {
  tier: MasteryTier;
  minHours: number;
  maxHours: number | null;
}[] {
  return MASTERY_TIERS.map((tier, idx) => {
    const minHours =
      idx === 0 ? 0 : Math.max(1, Math.round(goalHours * tier.minRatio));
    const nextTier = MASTERY_TIERS[idx + 1];
    const maxHours = nextTier
      ? Math.max(minHours + 1, Math.round(goalHours * nextTier.minRatio))
      : null;
    return { tier, minHours, maxHours };
  });
}

export function getCurrentTier(
  hours: number,
  goalHours: number
): {
  current: MasteryTier;
  minHours: number;
  nextTier: MasteryTier | null;
  nextHours: number | null;
  hoursToNext: number;
  tierProgress: number;
} {
  const scaled = getScaledTiers(goalHours);
  let activeIdx = 0;
  for (let i = 0; i < scaled.length; i++) {
    if (hours >= scaled[i].minHours) {
      activeIdx = i;
    }
  }
  const active = scaled[activeIdx];
  const next = scaled[activeIdx + 1] ?? null;
  const span = next ? Math.max(1, next.minHours - active.minHours) : 1;
  const tierProgress = next
    ? Math.min(1, Math.max(0, (hours - active.minHours) / span))
    : 1;
  return {
    current: active.tier,
    minHours: active.minHours,
    nextTier: next ? next.tier : null,
    nextHours: next ? next.minHours : null,
    hoursToNext: next ? Math.max(0, next.minHours - hours) : 0,
    tierProgress,
  };
}

/** Exclude massive single backdated seed blocks (>16h) when computing realistic daily pace and records. */
export function isOrganicSession(session: Session): boolean {
  return !session.id.startsWith('seed-base-') && session.durationMinutes <= 16 * 60;
}

export function getTotalHoursForSkill(sessions: Session[], skillId: string): number {
  return (
    sessions
      .filter((s) => s.skillId === skillId)
      .reduce((acc, s) => acc + s.durationMinutes, 0) / 60
  );
}

export function getTotalHours(sessions: Session[]): number {
  return sessions.reduce((acc, s) => acc + s.durationMinutes, 0) / 60;
}

export function computeStreaks(sessions: Session[]): {
  currentStreak: number;
  longestStreak: number;
} {
  const organic = sessions.filter(isOrganicSession);
  if (organic.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const uniqueKeys = Array.from(new Set(organic.map((s) => localDateKey(s.date)))).sort();
  let longest = 1;
  let running = 1;
  for (let i = 1; i < uniqueKeys.length; i++) {
    const prev = new Date(`${uniqueKeys[i - 1]}T00:00:00`);
    const curr = new Date(`${uniqueKeys[i]}T00:00:00`);
    const diff = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diff === 1) {
      running++;
      if (running > longest) longest = running;
    } else if (diff > 1) {
      running = 1;
    }
  }

  // Current streak counts back from today (or yesterday if not logged yet today)
  const keySet = new Set(uniqueKeys);
  const now = new Date();
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!keySet.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let current = 0;
  while (keySet.has(localDateKey(cursor))) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak: current, longestStreak: longest };
}

export function getWindowHours(sessions: Session[], days: number): number {
  const cutoff = Date.now() - days * 86400000;
  return (
    sessions
      .filter((s) => isOrganicSession(s) && new Date(s.date).getTime() >= cutoff)
      .reduce((acc, s) => acc + s.durationMinutes, 0) / 60
  );
}

export function getPaceStats(sessions: Session[]): {
  pace7DayPerDay: number;
  pace30DayPerDay: number;
  paceAllTimePerDay: number;
  hoursLast7Days: number;
  hoursLast30Days: number;
  avgSessionMinutes: number;
  avgFocusRating: number;
  totalSessions: number;
} {
  const organic = sessions.filter(isOrganicSession);
  const hours7 = getWindowHours(sessions, 7);
  const hours30 = getWindowHours(sessions, 30);

  let spanDays = 1;
  if (organic.length > 0) {
    const oldest = Math.min(...organic.map((s) => new Date(s.date).getTime()));
    spanDays = Math.max(1, Math.ceil((Date.now() - oldest) / 86400000));
  }
  const organicHours =
    organic.reduce((acc, s) => acc + s.durationMinutes, 0) / 60;

  const rated = organic.filter((s) => typeof s.focusRating === 'number');
  const avgFocus =
    rated.length > 0
      ? rated.reduce((acc, s) => acc + (s.focusRating ?? 0), 0) / rated.length
      : 0;

  return {
    pace7DayPerDay: hours7 / 7,
    pace30DayPerDay: hours30 / 30,
    paceAllTimePerDay: organicHours / spanDays,
    hoursLast7Days: hours7,
    hoursLast30Days: hours30,
    avgSessionMinutes:
      organic.length > 0
        ? organic.reduce((acc, s) => acc + s.durationMinutes, 0) / organic.length
        : 0,
    avgFocusRating: avgFocus,
    totalSessions: organic.length,
  };
}

export function getPaceStatus(
  skill: Skill,
  sessions: Session[],
  totalHours: number
): 'Ahead' | 'On Track' | 'Behind' | 'Paused' | 'Completed' {
  if (totalHours >= skill.goalHours || skill.status === 'completed') {
    return 'Completed';
  }
  if (skill.status === 'paused') {
    return 'Paused';
  }
  if (!skill.weeklyTargetHours || skill.weeklyTargetHours <= 0) {
    return 'On Track';
  }
  const weeklyActual = getWindowHours(
    sessions.filter((s) => s.skillId === skill.id),
    7
  );
  const ratio = weeklyActual / skill.weeklyTargetHours;
  if (ratio >= 1.1) return 'Ahead';
  if (ratio >= 0.78) return 'On Track';
  return 'Behind';
}

export function projectCompletion(
  remainingHours: number,
  dailyHours: number
): { date: Date | null; label: string; yearsText: string } {
  if (remainingHours <= 0) {
    return { date: new Date(), label: 'Goal reached', yearsText: 'Complete' };
  }
  if (dailyHours <= 0.01) {
    return { date: null, label: 'Log practice to estimate', yearsText: 'No pace yet' };
  }
  const days = remainingHours / dailyHours;
  const maxDays = 365 * 80;
  if (days > maxDays) {
    return {
      date: null,
      label: 'Over 80 years at current pace',
      yearsText: '80+ yrs',
    };
  }
  const target = new Date(Date.now() + days * 86400000);
  const label = target.toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  });
  const years = days / 365.25;
  const yearsText =
    years >= 1
      ? `${years.toFixed(1)} yrs`
      : days >= 30
        ? `${(days / 30.4).toFixed(1)} mos`
        : `${Math.ceil(days)} days`;
  return { date: target, label, yearsText };
}

export interface HeatmapCell {
  dateKey: string;
  date: Date;
  hours: number;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function buildAnnualHeatmap(sessions: Session[]): {
  weeks: HeatmapCell[][];
  monthLabels: { index: number; label: string }[];
  totalYearHours: number;
} {
  const byDay = new Map<string, { minutes: number; count: number }>();
  for (const s of sessions) {
    if (!isOrganicSession(s)) continue;
    const key = localDateKey(s.date);
    const existing = byDay.get(key) ?? { minutes: 0, count: 0 };
    existing.minutes += s.durationMinutes;
    existing.count += 1;
    byDay.set(key, existing);
  }

  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // Align start to Sunday 52 weeks back
  const start = new Date(end.getTime());
  start.setDate(end.getDate() - 364 - end.getDay());

  const weeks: HeatmapCell[][] = [];
  const monthLabels: { index: number; label: string }[] = [];
  let lastMonth = -1;
  let totalYearHours = 0;

  let cursor = new Date(start.getTime());
  let weekIdx = 0;
  while (cursor <= end) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(cursor.getTime());
      const key = localDateKey(cellDate);
      const entry = byDay.get(key);
      const hours = entry ? entry.minutes / 60 : 0;
      if (cellDate <= end) {
        totalYearHours += hours;
      }
      const level: 0 | 1 | 2 | 3 | 4 =
        hours === 0 ? 0 : hours < 0.75 ? 1 : hours < 1.5 ? 2 : hours < 3 ? 3 : 4;
      col.push({
        dateKey: key,
        date: cellDate,
        hours,
        count: entry?.count ?? 0,
        level,
      });
      if (d === 0 && cellDate.getMonth() !== lastMonth && cellDate <= end) {
        lastMonth = cellDate.getMonth();
        monthLabels.push({
          index: weekIdx,
          label: cellDate.toLocaleDateString(undefined, { month: 'short' }),
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(col);
    weekIdx++;
  }

  return { weeks, monthLabels, totalYearHours };
}

export type Granularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface SeriesPoint {
  label: string;
  subLabel: string;
  hours: number;
  count: number;
}

export function buildTimeSeries(
  sessions: Session[],
  granularity: Granularity
): SeriesPoint[] {
  const organic = sessions.filter(isOrganicSession);
  const now = new Date();
  const buckets = new Map<string, { label: string; subLabel: string; minutes: number; count: number }>();

  if (granularity === 'daily') {
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = localDateKey(d);
      buckets.set(key, {
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        subLabel: d.toLocaleDateString(undefined, { weekday: 'short' }),
        minutes: 0,
        count: 0,
      });
    }
    for (const s of organic) {
      const key = localDateKey(s.date);
      const b = buckets.get(key);
      if (b) {
        b.minutes += s.durationMinutes;
        b.count += 1;
      }
    }
  } else if (granularity === 'weekly') {
    const currWeek = startOfWeek(now);
    for (let i = 15; i >= 0; i--) {
      const ws = new Date(currWeek.getTime() - i * 7 * 86400000);
      const key = localDateKey(ws);
      buckets.set(key, {
        label: ws.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        subLabel: `Week of ${ws.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
        minutes: 0,
        count: 0,
      });
    }
    for (const s of organic) {
      const ws = startOfWeek(new Date(s.date));
      const key = localDateKey(ws);
      const b = buckets.get(key);
      if (b) {
        b.minutes += s.durationMinutes;
        b.count += 1;
      }
    }
  } else if (granularity === 'monthly') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.set(key, {
        label: d.toLocaleDateString(undefined, { month: 'short' }),
        subLabel: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        minutes: 0,
        count: 0,
      });
    }
    for (const s of organic) {
      const d = new Date(s.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const b = buckets.get(key);
      if (b) {
        b.minutes += s.durationMinutes;
        b.count += 1;
      }
    }
  } else {
    // Yearly
    const startYear =
      organic.length > 0
        ? Math.min(
            now.getFullYear() - 2,
            ...organic.map((s) => new Date(s.date).getFullYear())
          )
        : now.getFullYear() - 2;
    for (let y = startYear; y <= now.getFullYear(); y++) {
      buckets.set(String(y), {
        label: String(y),
        subLabel: `Year ${y}`,
        minutes: 0,
        count: 0,
      });
    }
    for (const s of organic) {
      const y = String(new Date(s.date).getFullYear());
      const b = buckets.get(y);
      if (b) {
        b.minutes += s.durationMinutes;
        b.count += 1;
      }
    }
  }

  return Array.from(buckets.values()).map((b) => ({
    label: b.label,
    subLabel: b.subLabel,
    hours: b.minutes / 60,
    count: b.count,
  }));
}

export function buildCumulativeSeries(
  sessions: Session[],
  weeklyTarget: number
): { label: string; actual: number; target: number }[] {
  const now = new Date();
  const baseCutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1).getTime();
  let runningBase =
    sessions
      .filter((s) => new Date(s.date).getTime() < baseCutoff)
      .reduce((acc, s) => acc + s.durationMinutes, 0) / 60;

  const monthlyTarget = (weeklyTarget > 0 ? weeklyTarget : 10) * 4.33;
  const points: { label: string; actual: number; target: number }[] = [];
  let runningTarget = runningBase;

  for (let i = 11; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const added =
      sessions
        .filter((s) => {
          const t = new Date(s.date).getTime();
          return t >= start.getTime() && t < end.getTime();
        })
        .reduce((acc, s) => acc + s.durationMinutes, 0) / 60;
    runningBase += added;
    runningTarget += monthlyTarget;
    points.push({
      label: start.toLocaleDateString(undefined, { month: 'short' }),
      actual: Number(runningBase.toFixed(1)),
      target: Number(runningTarget.toFixed(1)),
    });
  }

  return points;
}

export function buildSessionTypeBreakdown(sessions: Session[]): {
  id: SessionType;
  label: string;
  color: string;
  hours: number;
  percent: number;
  count: number;
}[] {
  const organic = sessions.filter(isOrganicSession);
  const totalMin = organic.reduce((acc, s) => acc + s.durationMinutes, 0) || 1;
  return SESSION_TYPES.map((st) => {
    const matching = organic.filter((s) => s.type === st.id);
    const mins = matching.reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      id: st.id,
      label: st.label,
      color: st.color,
      hours: mins / 60,
      percent: (mins / totalMin) * 100,
      count: matching.length,
    };
  });
}

export function buildDayOfWeekStats(sessions: Session[]): {
  label: string;
  hours: number;
  count: number;
}[] {
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const totals = names.map((label) => ({ label, minutes: 0, count: 0 }));
  for (const s of sessions) {
    if (!isOrganicSession(s)) continue;
    const d = new Date(s.date).getDay();
    const idx = d === 0 ? 6 : d - 1;
    totals[idx].minutes += s.durationMinutes;
    totals[idx].count += 1;
  }
  return totals.map((t) => ({
    label: t.label,
    hours: t.minutes / 60,
    count: t.count,
  }));
}

export function buildTimeOfDayStats(sessions: Session[]): {
  label: string;
  range: string;
  hours: number;
  count: number;
}[] {
  const slots = [
    { label: 'Early', range: '04:00–08:00', minutes: 0, count: 0 },
    { label: 'Morning', range: '08:00–12:00', minutes: 0, count: 0 },
    { label: 'Afternoon', range: '12:00–17:00', minutes: 0, count: 0 },
    { label: 'Evening', range: '17:00–21:00', minutes: 0, count: 0 },
    { label: 'Night', range: '21:00–04:00', minutes: 0, count: 0 },
  ];
  for (const s of sessions) {
    if (!isOrganicSession(s)) continue;
    const h = new Date(s.date).getHours();
    let idx = 4;
    if (h >= 4 && h < 8) idx = 0;
    else if (h >= 8 && h < 12) idx = 1;
    else if (h >= 12 && h < 17) idx = 2;
    else if (h >= 17 && h < 21) idx = 3;
    slots[idx].minutes += s.durationMinutes;
    slots[idx].count += 1;
  }
  return slots.map((slot) => ({
    label: slot.label,
    range: slot.range,
    hours: slot.minutes / 60,
    count: slot.count,
  }));
}

export function computePersonalRecords(sessions: Session[]): {
  longestSessionMinutes: number;
  longestSessionDate: string | null;
  bestDayHours: number;
  bestDayKey: string | null;
  bestWeekHours: number;
  bestMonthHours: number;
} {
  const organic = sessions.filter(isOrganicSession);
  let longestMin = 0;
  let longestDate: string | null = null;
  const byDay = new Map<string, number>();
  const byWeek = new Map<string, number>();
  const byMonth = new Map<string, number>();

  for (const s of organic) {
    if (s.durationMinutes > longestMin) {
      longestMin = s.durationMinutes;
      longestDate = s.date;
    }
    const d = new Date(s.date);
    const dKey = localDateKey(d);
    const wKey = localDateKey(startOfWeek(d));
    const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    byDay.set(dKey, (byDay.get(dKey) ?? 0) + s.durationMinutes);
    byWeek.set(wKey, (byWeek.get(wKey) ?? 0) + s.durationMinutes);
    byMonth.set(mKey, (byMonth.get(mKey) ?? 0) + s.durationMinutes);
  }

  let bestDayMin = 0;
  let bestDayKey: string | null = null;
  byDay.forEach((mins, key) => {
    if (mins > bestDayMin) {
      bestDayMin = mins;
      bestDayKey = key;
    }
  });

  const bestWeekMin = Math.max(0, ...Array.from(byWeek.values()));
  const bestMonthMin = Math.max(0, ...Array.from(byMonth.values()));

  return {
    longestSessionMinutes: longestMin,
    longestSessionDate: longestDate,
    bestDayHours: bestDayMin / 60,
    bestDayKey,
    bestWeekHours: bestWeekMin / 60,
    bestMonthHours: bestMonthMin / 60,
  };
}

export function computeAchievements(
  skills: Skill[],
  sessions: Session[]
): AchievementProgress[] {
  const totalHrs = getTotalHours(sessions);
  const { longestStreak } = computeStreaks(sessions);
  const records = computePersonalRecords(sessions);
  const organic = sessions.filter(isOrganicSession);
  const morningCount = organic.filter((s) => new Date(s.date).getHours() < 8).length;
  const nightCount = organic.filter((s) => new Date(s.date).getHours() >= 21).length;
  const practicedSkills = new Set(organic.map((s) => s.skillId)).size;
  const deliberateHours =
    sessions
      .filter((s) => s.type === 'deliberate' || s.type === 'flow')
      .reduce((acc, s) => acc + s.durationMinutes, 0) / 60;
  const notesCount = organic.filter((s) => (s.notes ?? '').trim().length > 0).length;
  const validSkillsCount = skills.length > 0 ? practicedSkills : 0;

  const progressMap: Record<
    string,
    { current: number; target: number; currentValue: string; targetValue: string }
  > = {
    'first-hour': {
      current: totalHrs,
      target: 1,
      currentValue: `${formatHours(totalHrs, 1)} h`,
      targetValue: '1 h',
    },
    'streak-7': {
      current: longestStreak,
      target: 7,
      currentValue: `${longestStreak} d`,
      targetValue: '7 d',
    },
    'streak-30': {
      current: longestStreak,
      target: 30,
      currentValue: `${longestStreak} d`,
      targetValue: '30 d',
    },
    'club-100': {
      current: totalHrs,
      target: 100,
      currentValue: `${formatHours(totalHrs, 0)} h`,
      targetValue: '100 h',
    },
    'club-1000': {
      current: totalHrs,
      target: 1000,
      currentValue: `${formatHours(totalHrs, 0)} h`,
      targetValue: '1,000 h',
    },
    'deep-week': {
      current: records.bestWeekHours,
      target: 15,
      currentValue: `${formatHours(records.bestWeekHours, 1)} h`,
      targetValue: '15 h',
    },
    marathon: {
      current: records.longestSessionMinutes,
      target: 180,
      currentValue: `${Math.round(records.longestSessionMinutes)} m`,
      targetValue: '180 m',
    },
    'early-bird': {
      current: morningCount,
      target: 10,
      currentValue: `${morningCount}`,
      targetValue: '10',
    },
    'night-owl': {
      current: nightCount,
      target: 10,
      currentValue: `${nightCount}`,
      targetValue: '10',
    },
    polymath: {
      current: validSkillsCount,
      target: 3,
      currentValue: `${validSkillsCount}`,
      targetValue: '3 skills',
    },
    'deliberate-core': {
      current: deliberateHours,
      target: 50,
      currentValue: `${formatHours(deliberateHours, 0)} h`,
      targetValue: '50 h',
    },
    'journal-keeper': {
      current: notesCount,
      target: 20,
      currentValue: `${notesCount}`,
      targetValue: '20 notes',
    },
  };

  return ACHIEVEMENT_DEFS.map((def) => {
    const stat = progressMap[def.id];
    const ratio = Math.min(1, stat.current / stat.target);
    return {
      ...def,
      unlocked: stat.current >= stat.target,
      progress: ratio,
      currentValue: stat.currentValue,
      targetValue: stat.targetValue,
    };
  });
}
