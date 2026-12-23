import type { HydrationState, WaterLog } from '../types/hydration';
import { getLocalDayKey } from '../utils/hydrationLogic';

const DEVICE_ID = 'ios-maya-15pro';
const HOUSEHOLD_ID = 'hh_chen_family';

function makeDayKeyOffset(daysAgo: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - daysAgo);
  return getLocalDayKey(d);
}

function makeTimestampOnDay(daysAgo: number, hour: number, minute: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function buildDeterministicHistory(baseDate: Date = new Date()): WaterLog[] {
  const logs: WaterLog[] = [];
  let seq = 1;

  const pushLog = (
    memberId: string,
    daysAgo: number,
    hour: number,
    minute: number,
    amountMl: number,
    drinkType: WaterLog['drinkType'],
    containerLabel: string,
    source: WaterLog['source'] = 'tap',
    loggedByMemberId?: string
  ) => {
    const loggedAt = makeTimestampOnDay(daysAgo, hour, minute, baseDate);
    const dayKey = makeDayKeyOffset(daysAgo, baseDate);
    const factor =
      drinkType === 'coffee'
        ? 0.8
        : drinkType === 'tea'
          ? 0.95
          : drinkType === 'electrolytes'
            ? 1.1
            : 1.0;

    logs.push({
      id: `log_seed_${seq++}`,
      householdId: HOUSEHOLD_ID,
      memberId,
      amountMl,
      effectiveMl: Math.round(amountMl * factor),
      drinkType,
      containerLabel,
      loggedAt,
      dayKey,
      loggedByMemberId,
      source,
      sync: {
        hlcTimestamp: `${loggedAt}-000${seq}-${DEVICE_ID}`,
        deviceId: DEVICE_ID,
        revision: 1,
        syncStatus: 'local',
        deletedAt: null,
      },
    });
  };

  const pushRelativeTodayLog = (
    memberId: string,
    minutesAgo: number,
    amountMl: number,
    drinkType: WaterLog['drinkType'],
    containerLabel: string,
    source: WaterLog['source'] = 'tap',
    loggedByMemberId?: string
  ) => {
    const startOfToday = new Date(baseDate);
    startOfToday.setHours(0, 5, 0, 0);
    const targetMs = Math.max(
      startOfToday.getTime(),
      baseDate.getTime() - minutesAgo * 60 * 1000
    );
    const d = new Date(targetMs);
    const loggedAt = d.toISOString();
    const dayKey = getLocalDayKey(baseDate);
    const factor =
      drinkType === 'coffee'
        ? 0.8
        : drinkType === 'tea'
          ? 0.95
          : drinkType === 'electrolytes'
            ? 1.1
            : 1.0;

    logs.push({
      id: `log_seed_${seq++}`,
      householdId: HOUSEHOLD_ID,
      memberId,
      amountMl,
      effectiveMl: Math.round(amountMl * factor),
      drinkType,
      containerLabel,
      loggedAt,
      dayKey,
      loggedByMemberId,
      source,
      sync: {
        hlcTimestamp: `${loggedAt}-000${seq}-${DEVICE_ID}`,
        deviceId: DEVICE_ID,
        revision: 1,
        syncStatus: 'local',
        deletedAt: null,
      },
    });
  };

  // Today's realistic logs anchored safely in the past relative to baseDate
  // Maya (goal 2200ml): 1550ml (~70%)
  pushRelativeTodayLog('mem_maya', 220, 250, 'water', 'Glass', 'tap');
  pushRelativeTodayLog('mem_maya', 155, 250, 'coffee', 'Glass', 'tap');
  pushRelativeTodayLog('mem_maya', 95, 500, 'water', 'Bottle', 'voice');
  pushRelativeTodayLog('mem_maya', 15, 550, 'sparkling', 'Bottle', 'notification');

  // Liam (goal 2600ml): 1900ml (~73%)
  pushRelativeTodayLog('mem_liam', 230, 500, 'water', 'Bottle', 'tap');
  pushRelativeTodayLog('mem_liam', 130, 950, 'electrolytes', 'Hydro Flask', 'tap');
  pushRelativeTodayLog('mem_liam', 55, 450, 'water', 'Bottle', 'widget');

  // Noah (goal 1300ml): 550ml (~42% -> furthest behind!)
  pushRelativeTodayLog('mem_noah', 210, 150, 'water', 'Kids Cup', 'caregiver', 'mem_maya');
  pushRelativeTodayLog('mem_noah', 140, 250, 'water', 'Glass', 'caregiver', 'mem_maya');
  pushRelativeTodayLog('mem_noah', 85, 150, 'water', 'Kids Cup', 'caregiver', 'mem_liam');

  // Grandpa Arthur (goal 1800ml): 1000ml (~56%)
  pushRelativeTodayLog('mem_arthur', 215, 250, 'tea', 'Glass', 'tap');
  pushRelativeTodayLog('mem_arthur', 125, 250, 'water', 'Glass', 'notification');
  pushRelativeTodayLog('mem_arthur', 60, 500, 'water', 'Bottle', 'caregiver', 'mem_maya');

  // Past 29 days deterministic hydration history for rich 7-day & 30-day charts and gentle streaks
  const memberPatterns: Array<{ id: string; goal: number; ratios: number[] }> = [
    {
      id: 'mem_maya',
      goal: 2200,
      ratios: [
        0.95, 1.05, 0.88, 0.92, 0.84, 1.02, 0.72, 0.96, 1.08, 0.85,
        0.91, 0.78, 1.0, 0.94, 0.86, 0.98, 1.04, 0.82, 0.9, 0.74,
        0.92, 1.01, 0.88, 0.95, 0.81, 1.06, 0.93, 0.85, 0.97,
      ],
    },
    {
      id: 'mem_liam',
      goal: 2600,
      ratios: [
        1.02, 0.92, 0.86, 0.98, 0.75, 0.89, 0.94, 1.05, 0.82, 0.91,
        0.87, 0.96, 0.79, 1.04, 0.92, 0.88, 0.95, 1.01, 0.84, 0.9,
        0.77, 0.93, 0.99, 0.86, 0.92, 0.83, 1.07, 0.91, 0.89,
      ],
    },
    {
      id: 'mem_noah',
      goal: 1300,
      ratios: [
        0.88, 0.94, 0.85, 0.76, 0.92, 1.0, 0.84, 0.9, 0.82, 0.95,
        0.78, 0.86, 0.93, 0.89, 1.02, 0.81, 0.87, 0.91, 0.75, 0.88,
        0.96, 0.84, 0.92, 0.87, 0.9, 0.83, 0.95, 0.88, 0.91,
      ],
    },
    {
      id: 'mem_arthur',
      goal: 1800,
      ratios: [
        0.92, 0.86, 0.94, 0.89, 0.83, 0.97, 0.81, 0.74, 0.91, 0.88,
        0.95, 0.84, 0.9, 0.82, 0.93, 0.87, 0.79, 0.94, 0.86, 0.91,
        0.85, 0.98, 0.89, 0.83, 0.92, 0.87, 0.9, 0.84, 0.96,
      ],
    },
  ];

  for (const mp of memberPatterns) {
    mp.ratios.forEach((ratio, idx) => {
      const daysAgo = idx + 1;
      const totalMl = Math.round((mp.goal * ratio) / 50) * 50;
      const morning = Math.round(totalMl * 0.4);
      const afternoon = totalMl - morning;
      pushLog(mp.id, daysAgo, 9, 30, morning, 'water', 'Bottle', 'tap');
      pushLog(mp.id, daysAgo, 15, 15, afternoon, 'water', 'Bottle', 'tap');
    });
  }

  return logs;
}

export function createSeedState(baseDate: Date = new Date()): HydrationState {
  const nowIso = baseDate.toISOString();

  return {
    version: 1,
    household: {
      id: HOUSEHOLD_ID,
      name: 'Chen Family Home',
      cloudSyncEnabled: false,
      inviteCode: 'THR-8492-K7',
      lastSyncedAt: null,
      deviceId: DEVICE_ID,
    },
    activeMemberId: 'mem_maya',
    preferences: {
      theme: 'light',
      typeScale: 'standard',
      hapticsEnabled: true,
      operatorMemberId: 'mem_maya',
    },
    containers: [
      { id: 'cnt_kidcup', householdId: HOUSEHOLD_ID, label: 'Kids Cup', amountMl: 150, icon: 'kidcup', sortOrder: 1 },
      { id: 'cnt_glass', householdId: HOUSEHOLD_ID, label: 'Glass', amountMl: 250, icon: 'glass', sortOrder: 2 },
      { id: 'cnt_bottle', householdId: HOUSEHOLD_ID, label: 'Bottle', amountMl: 500, icon: 'bottle', sortOrder: 3 },
      { id: 'cnt_flask', householdId: HOUSEHOLD_ID, label: 'Hydro Flask', amountMl: 950, icon: 'flask', sortOrder: 4 },
    ],
    members: [
      {
        id: 'mem_maya',
        householdId: HOUSEHOLD_ID,
        name: 'Maya',
        role: 'adult',
        theme: 'sky',
        avatarUrl: '/src/assets/images/avatar_maya_1798009953493.jpg',
        unit: 'ml',
        dailyGoalMl: 2200,
        archived: false,
        defaultContainerId: 'cnt_glass',
        reminder: {
          memberId: 'mem_maya',
          enabled: true,
          wakeTime: '07:00',
          sleepTime: '22:00',
          intervalMinutes: 90,
          goalAwareSuppression: true,
          recentLogCooldownMinutes: 45,
          snoozedUntilIso: null,
        },
        createdAt: nowIso,
        sync: {
          hlcTimestamp: `${nowIso}-0001-${DEVICE_ID}`,
          deviceId: DEVICE_ID,
          revision: 1,
          syncStatus: 'local',
        },
      },
      {
        id: 'mem_liam',
        householdId: HOUSEHOLD_ID,
        name: 'Liam',
        role: 'adult',
        theme: 'sage',
        avatarUrl: '/src/assets/images/avatar_liam_1798009954259.jpg',
        unit: 'oz',
        dailyGoalMl: 2600,
        archived: false,
        defaultContainerId: 'cnt_bottle',
        reminder: {
          memberId: 'mem_liam',
          enabled: true,
          wakeTime: '06:30',
          sleepTime: '22:30',
          intervalMinutes: 120,
          goalAwareSuppression: true,
          recentLogCooldownMinutes: 60,
          snoozedUntilIso: null,
        },
        createdAt: nowIso,
        sync: {
          hlcTimestamp: `${nowIso}-0002-${DEVICE_ID}`,
          deviceId: DEVICE_ID,
          revision: 1,
          syncStatus: 'local',
        },
      },
      {
        id: 'mem_noah',
        householdId: HOUSEHOLD_ID,
        name: 'Noah',
        role: 'kid',
        theme: 'amber',
        avatarUrl: '/src/assets/images/avatar_noah_1798009954402.jpg',
        unit: 'ml',
        dailyGoalMl: 1300,
        archived: false,
        defaultContainerId: 'cnt_kidcup',
        reminder: {
          memberId: 'mem_noah',
          enabled: true,
          wakeTime: '07:30',
          sleepTime: '20:00',
          intervalMinutes: 75,
          goalAwareSuppression: true,
          recentLogCooldownMinutes: 40,
          snoozedUntilIso: null,
        },
        createdAt: nowIso,
        sync: {
          hlcTimestamp: `${nowIso}-0003-${DEVICE_ID}`,
          deviceId: DEVICE_ID,
          revision: 1,
          syncStatus: 'local',
        },
      },
      {
        id: 'mem_arthur',
        householdId: HOUSEHOLD_ID,
        name: 'Arthur',
        role: 'senior',
        theme: 'lavender',
        avatarUrl: '/src/assets/images/avatar_arthur_1798009953822.jpg',
        unit: 'oz',
        dailyGoalMl: 1800,
        archived: false,
        defaultContainerId: 'cnt_glass',
        reminder: {
          memberId: 'mem_arthur',
          enabled: true,
          wakeTime: '07:00',
          sleepTime: '21:00',
          intervalMinutes: 90,
          goalAwareSuppression: true,
          recentLogCooldownMinutes: 45,
          snoozedUntilIso: null,
        },
        createdAt: nowIso,
        sync: {
          hlcTimestamp: `${nowIso}-0004-${DEVICE_ID}`,
          deviceId: DEVICE_ID,
          revision: 1,
          syncStatus: 'local',
        },
      },
    ],
    logs: buildDeterministicHistory(baseDate),
  };
}
