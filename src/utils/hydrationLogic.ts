import {
  DRINK_TYPES,
  type ContainerPreset,
  type DrinkType,
  type HydrationState,
  type Member,
  type VolumeUnit,
  type WaterLog,
} from '../types/hydration';

const ML_PER_FL_OZ = 29.5735;

export function mlToOz(ml: number): number {
  return Math.round((ml / ML_PER_FL_OZ) * 10) / 10;
}

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_FL_OZ);
}

export function formatVolume(ml: number, unit: VolumeUnit, compact = false): string {
  if (unit === 'oz') {
    const oz = mlToOz(ml);
    const num = Number.isInteger(oz) ? String(oz) : oz.toFixed(1).replace(/\.0$/, '');
    return compact ? `${num}oz` : `${num} oz`;
  }
  const rounded = Math.round(ml);
  return compact ? `${rounded}ml` : `${rounded} ml`;
}

export function getLocalDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getEffectiveHydrationMl(amountMl: number, drinkType: DrinkType): number {
  const factor = DRINK_TYPES[drinkType]?.hydrationFactor ?? 1.0;
  return Math.round(amountMl * factor);
}

export function getMemberDayLogs(
  logs: WaterLog[],
  memberId: string,
  dayKey: string = getLocalDayKey()
): WaterLog[] {
  return logs
    .filter((l) => l.memberId === memberId && l.dayKey === dayKey && !l.sync.deletedAt)
    .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
}

export function getMemberDayTotalMl(
  logs: WaterLog[],
  memberId: string,
  dayKey: string = getLocalDayKey()
): number {
  return getMemberDayLogs(logs, memberId, dayKey).reduce((sum, l) => sum + l.amountMl, 0);
}

export interface MemberProgress {
  member: Member;
  totalMl: number;
  goalMl: number;
  remainingMl: number;
  percentage: number; // uncapped integer %
  clampedRatio: number; // 0..1
  hitGentleTarget: boolean; // >= 80%
  hitFullGoal: boolean; // >= 100%
}

export function getMemberProgress(
  member: Member,
  logs: WaterLog[],
  dayKey: string = getLocalDayKey()
): MemberProgress {
  const totalMl = getMemberDayTotalMl(logs, member.id, dayKey);
  const goalMl = Math.max(1, member.dailyGoalMl);
  const rawRatio = totalMl / goalMl;
  const percentage = Math.round(rawRatio * 100);
  return {
    member,
    totalMl,
    goalMl,
    remainingMl: Math.max(0, goalMl - totalMl),
    percentage,
    clampedRatio: Math.min(1, Math.max(0, rawRatio)),
    hitGentleTarget: rawRatio >= 0.8,
    hitFullGoal: rawRatio >= 1.0,
  };
}

/**
 * Household Overview Dashboard: sort active members by who is furthest behind
 * on their daily hydration goal (lowest % first, tie-break by largest remaining ml).
 */
export function sortMembersFurthestBehind(
  members: Member[],
  logs: WaterLog[],
  dayKey: string = getLocalDayKey()
): MemberProgress[] {
  return members
    .filter((m) => !m.archived)
    .map((m) => getMemberProgress(m, logs, dayKey))
    .sort((a, b) => {
      if (a.percentage !== b.percentage) {
        return a.percentage - b.percentage;
      }
      return b.remainingMl - a.remainingMl;
    });
}

/**
 * Gentle Streak: consecutive days where member reached >= 80% of daily goal.
 * If today is already >= 80%, includes today; otherwise counts consecutive
 * qualifying days ending yesterday so the streak stays encouraging mid-day.
 */
export function computeGentleStreak(
  member: Member,
  logs: WaterLog[],
  todayDate: Date = new Date(),
  maxLookbackDays = 60
): number {
  const thresholdMl = member.dailyGoalMl * 0.8;
  const totalsByDay = new Map<string, number>();

  for (const l of logs) {
    if (l.memberId === member.id && !l.sync.deletedAt) {
      totalsByDay.set(l.dayKey, (totalsByDay.get(l.dayKey) ?? 0) + l.amountMl);
    }
  }

  let streak = 0;
  const todayKey = getLocalDayKey(todayDate);
  const todayMet = (totalsByDay.get(todayKey) ?? 0) >= thresholdMl;

  const startOffset = todayMet ? 0 : 1;

  for (let offset = startOffset; offset < maxLookbackDays; offset++) {
    const d = new Date(todayDate);
    d.setDate(d.getDate() - offset);
    const key = getLocalDayKey(d);
    const total = totalsByDay.get(key) ?? 0;
    if (total >= thresholdMl) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Household Streak: consecutive days where the active household average completion >= 80%.
 */
export function computeHouseholdStreak(
  members: Member[],
  logs: WaterLog[],
  todayDate: Date = new Date(),
  maxLookbackDays = 60
): number {
  const activeMembers = members.filter((m) => !m.archived);
  if (activeMembers.length === 0) return 0;

  const dayRatioMet = (date: Date): boolean => {
    const key = getLocalDayKey(date);
    const avgRatio =
      activeMembers.reduce((sum, m) => {
        const total = getMemberDayTotalMl(logs, m.id, key);
        return sum + Math.min(1.2, total / Math.max(1, m.dailyGoalMl));
      }, 0) / activeMembers.length;
    return avgRatio >= 0.8;
  };

  let streak = 0;
  const startOffset = dayRatioMet(todayDate) ? 0 : 1;

  for (let offset = startOffset; offset < maxLookbackDays; offset++) {
    const d = new Date(todayDate);
    d.setDate(d.getDate() - offset);
    if (dayRatioMet(d)) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

export interface DailySeriesPoint {
  dayKey: string;
  label: string;
  shortLabel: string;
  totalMl: number;
  goalMl: number;
  percentage: number;
  hitGentleTarget: boolean;
  isToday: boolean;
}

export function getDailySeries(
  member: Member,
  logs: WaterLog[],
  days: 7 | 30,
  todayDate: Date = new Date()
): DailySeriesPoint[] {
  const points: DailySeriesPoint[] = [];
  const weekdayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const mdFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(todayDate);
    d.setDate(d.getDate() - i);
    const dayKey = getLocalDayKey(d);
    const totalMl = getMemberDayTotalMl(logs, member.id, dayKey);
    const percentage = Math.round((totalMl / Math.max(1, member.dailyGoalMl)) * 100);
    points.push({
      dayKey,
      label: mdFmt.format(d),
      shortLabel: days === 7 ? weekdayFmt.format(d) : String(d.getDate()),
      totalMl,
      goalMl: member.dailyGoalMl,
      percentage,
      hitGentleTarget: totalMl >= member.dailyGoalMl * 0.8,
      isToday: i === 0,
    });
  }

  return points;
}

export function findPreferredContainer(
  member: Member,
  containers: ContainerPreset[]
): ContainerPreset {
  return (
    containers.find((c) => c.id === member.defaultContainerId) ??
    containers[0] ?? {
      id: 'cnt_fallback',
      householdId: member.householdId,
      label: 'Glass',
      amountMl: 250,
      icon: 'glass',
      sortOrder: 1,
    }
  );
}

export function exportLogsToCsv(state: HydrationState): string {
  const memberById = new Map(state.members.map((m) => [m.id, m]));
  const headers = [
    'log_id',
    'day',
    'logged_at',
    'member_name',
    'amount_ml',
    'amount_oz',
    'drink_type',
    'container',
    'source',
    'logged_by',
  ];

  const rows = state.logs
    .filter((l) => !l.sync.deletedAt)
    .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime())
    .map((l) => {
      const member = memberById.get(l.memberId);
      const caregiver = l.loggedByMemberId ? memberById.get(l.loggedByMemberId) : null;
      const cells = [
        l.id,
        l.dayKey,
        l.loggedAt,
        member?.name ?? l.memberId,
        String(l.amountMl),
        String(mlToOz(l.amountMl)),
        l.drinkType,
        l.containerLabel,
        l.source,
        caregiver?.name ?? '',
      ];
      return cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');
    });

  return [headers.join(','), ...rows].join('\n');
}

export function exportStateToJson(state: HydrationState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Thirstie',
      schemaVersion: state.version,
      household: state.household,
      members: state.members,
      containers: state.containers,
      logs: state.logs.filter((l) => !l.sync.deletedAt),
    },
    null,
    2
  );
}

export function generateHouseholdInviteCode(seed?: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = (i: number) => {
    if (typeof seed === 'number') {
      const x = Math.sin(seed + i * 17.3) * 10000;
      return x - Math.floor(x);
    }
    return Math.random();
  };
  let digits = '';
  for (let i = 0; i < 4; i++) {
    digits += Math.floor(rand(i) * 10);
  }
  let suffix = '';
  for (let i = 0; i < 2; i++) {
    suffix += chars[Math.floor(rand(i + 10) * chars.length)];
  }
  return `THR-${digits}-${suffix}`;
}
