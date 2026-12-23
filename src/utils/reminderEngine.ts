import type { Member, WaterLog } from '../types/hydration';
import { getLocalDayKey, getMemberDayLogs, getMemberDayTotalMl } from './hydrationLogic';

export type ReminderDecisionCode =
  | 'disabled'
  | 'quiet_hours'
  | 'snoozed'
  | 'goal_met'
  | 'recent_log'
  | 'ahead_of_pace'
  | 'ready_to_notify';

export interface ReminderEvaluation {
  shouldNotify: boolean;
  code: ReminderDecisionCode;
  headline: string;
  detail: string;
  expectedPacePct: number;
  actualPct: number;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  return h * 60 + m;
}

export function isWithinQuietHours(
  nowMinutes: number,
  wakeTime: string,
  sleepTime: string
): boolean {
  const wake = parseTimeToMinutes(wakeTime);
  const sleep = parseTimeToMinutes(sleepTime);

  if (wake === sleep) return false;

  // Standard day schedule: awake from wake..sleep (e.g. 07:00..22:00), quiet outside
  if (wake < sleep) {
    return nowMinutes < wake || nowMinutes >= sleep;
  }

  // Inverted / night-shift schedule: awake from wake..midnight and midnight..sleep
  return nowMinutes >= sleep && nowMinutes < wake;
}

export function computeExpectedPaceRatio(
  nowMinutes: number,
  wakeTime: string,
  sleepTime: string
): number {
  const wake = parseTimeToMinutes(wakeTime);
  const sleep = parseTimeToMinutes(sleepTime);

  let awakeDuration: number;
  let elapsed: number;

  if (wake < sleep) {
    awakeDuration = Math.max(60, sleep - wake);
    elapsed = Math.max(0, Math.min(awakeDuration, nowMinutes - wake));
  } else {
    awakeDuration = Math.max(60, 1440 - wake + sleep);
    elapsed =
      nowMinutes >= wake
        ? nowMinutes - wake
        : Math.min(awakeDuration, 1440 - wake + nowMinutes);
  }

  return elapsed / awakeDuration;
}

/**
 * Intelligent, Non-Annoying Goal-Aware Reminder Evaluator:
 * Evaluates quiet hours, snooze window, goal completion, recent log cooldown,
 * and expected daytime hydration pace before permitting a notification.
 */
export function evaluateMemberReminder(
  member: Member,
  logs: WaterLog[],
  now: Date = new Date()
): ReminderEvaluation {
  const schedule = member.reminder;
  const dayKey = getLocalDayKey(now);
  const totalMl = getMemberDayTotalMl(logs, member.id, dayKey);
  const actualRatio = totalMl / Math.max(1, member.dailyGoalMl);
  const actualPct = Math.round(actualRatio * 100);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const expectedRatio = computeExpectedPaceRatio(nowMinutes, schedule.wakeTime, schedule.sleepTime);
  const expectedPacePct = Math.round(expectedRatio * 100);

  if (!schedule.enabled) {
    return {
      shouldNotify: false,
      code: 'disabled',
      headline: 'Reminders paused',
      detail: `Notifications are turned off for ${member.name}.`,
      expectedPacePct,
      actualPct,
    };
  }

  if (isWithinQuietHours(nowMinutes, schedule.wakeTime, schedule.sleepTime)) {
    return {
      shouldNotify: false,
      code: 'quiet_hours',
      headline: 'Suppressed by Quiet Hours',
      detail: `Quiet hours active (${schedule.sleepTime} – ${schedule.wakeTime}). No alerts will interrupt rest.`,
      expectedPacePct,
      actualPct,
    };
  }

  if (schedule.snoozedUntilIso) {
    const snoozeUntil = new Date(schedule.snoozedUntilIso).getTime();
    if (snoozeUntil > now.getTime()) {
      const minsLeft = Math.max(1, Math.ceil((snoozeUntil - now.getTime()) / 60000));
      return {
        shouldNotify: false,
        code: 'snoozed',
        headline: `Snoozed for ${minsLeft}m`,
        detail: `${member.name}'s next nudge is snoozed for ${minsLeft} more minutes.`,
        expectedPacePct,
        actualPct,
      };
    }
  }

  if (schedule.goalAwareSuppression && actualRatio >= 1.0) {
    return {
      shouldNotify: false,
      code: 'goal_met',
      headline: 'Daily goal reached',
      detail: `${member.name} already reached ${actualPct}% of today's goal. Remaining reminders skipped.`,
      expectedPacePct,
      actualPct,
    };
  }

  const todayLogs = getMemberDayLogs(logs, member.id, dayKey);
  if (schedule.goalAwareSuppression && todayLogs.length > 0) {
    const lastLogMs = new Date(todayLogs[0].loggedAt).getTime();
    const minutesSinceLast = Math.floor((now.getTime() - lastLogMs) / 60000);
    if (minutesSinceLast >= 0 && minutesSinceLast < schedule.recentLogCooldownMinutes) {
      return {
        shouldNotify: false,
        code: 'recent_log',
        headline: 'Suppressed after recent log',
        detail: `${member.name} logged ${todayLogs[0].amountMl} ml ${minutesSinceLast}m ago (cooldown ${schedule.recentLogCooldownMinutes}m).`,
        expectedPacePct,
        actualPct,
      };
    }
  }

  if (schedule.goalAwareSuppression && actualRatio >= expectedRatio + 0.08 && actualRatio > 0.2) {
    return {
      shouldNotify: false,
      code: 'ahead_of_pace',
      headline: 'Ahead of daily pace',
      detail: `${member.name} is at ${actualPct}% vs. ${expectedPacePct}% expected pace. Nudge skipped.`,
      expectedPacePct,
      actualPct,
    };
  }

  const behindBy = Math.max(0, expectedPacePct - actualPct);
  return {
    shouldNotify: true,
    code: 'ready_to_notify',
    headline: 'Ready for gentle nudge',
    detail:
      behindBy > 0
        ? `${member.name} is ${behindBy}% behind daytime pace (${actualPct}% vs. ${expectedPacePct}% target window).`
        : `${member.name} is ready for a scheduled ${schedule.intervalMinutes}m hydration reminder.`,
    expectedPacePct,
    actualPct,
  };
}
