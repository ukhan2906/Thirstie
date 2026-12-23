import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../data/seedData';
import { evaluateMemberReminder, isWithinQuietHours } from './reminderEngine';

test('quiet hours correctly blocks night windows and permits daytime', () => {
  // Awake 07:00..22:00
  assert.equal(isWithinQuietHours(6 * 60 + 30, '07:00', '22:00'), true);
  assert.equal(isWithinQuietHours(22 * 60 + 15, '07:00', '22:00'), true);
  assert.equal(isWithinQuietHours(14 * 60, '07:00', '22:00'), false);
});

test('goal-aware suppression skips reminders when recent log or ahead of pace', () => {
  const base = new Date('2026-12-22T14:25:00');
  const state = createSeedState(base);
  const maya = state.members.find((m) => m.id === 'mem_maya')!;

  // Maya's last seed log is at 14:10 -> 15 min ago (< 45m cooldown)
  const recentDecision = evaluateMemberReminder(maya, state.logs, base);
  assert.equal(recentDecision.shouldNotify, false);
  assert.equal(recentDecision.code, 'recent_log');

  // At 15:30, Noah is at 42% vs ~64% expected pace, last log was 12:45 -> should notify!
  const afternoon = new Date('2026-12-22T15:30:00');
  const noah = state.members.find((m) => m.id === 'mem_noah')!;
  const noahDecision = evaluateMemberReminder(noah, state.logs, afternoon);
  assert.equal(noahDecision.shouldNotify, true);
  assert.equal(noahDecision.code, 'ready_to_notify');
});

test('snoozed reminder stays suppressed until snooze expires', () => {
  const now = new Date('2026-12-22T15:30:00');
  const state = createSeedState(now);
  const noah = {
    ...state.members.find((m) => m.id === 'mem_noah')!,
    reminder: {
      ...state.members.find((m) => m.id === 'mem_noah')!.reminder,
      snoozedUntilIso: new Date('2026-12-22T16:00:00').toISOString(),
    },
  };

  const decision = evaluateMemberReminder(noah, state.logs, now);
  assert.equal(decision.shouldNotify, false);
  assert.equal(decision.code, 'snoozed');
});
