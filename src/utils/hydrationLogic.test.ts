import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../data/seedData';
import {
  computeGentleStreak,
  computeHouseholdStreak,
  exportLogsToCsv,
  formatVolume,
  getDailySeries,
  getMemberProgress,
  mlToOz,
  ozToMl,
  sortMembersFurthestBehind,
} from './hydrationLogic';

test('unit conversions between ml and oz are consistent', () => {
  assert.equal(mlToOz(250), 8.5);
  assert.equal(ozToMl(8), 237);
  assert.equal(formatVolume(500, 'ml'), '500 ml');
  assert.equal(formatVolume(295.735, 'oz'), '10 oz');
});

test('household overview sorts active members furthest behind first', () => {
  const fixedNow = new Date('2026-12-22T15:00:00');
  const state = createSeedState(fixedNow);
  const sorted = sortMembersFurthestBehind(state.members, state.logs, '2026-12-22');

  assert.equal(sorted.length, 4);
  // Noah is 550/1300 (42%), Arthur is 1000/1800 (56%), Maya is 1550/2200 (70%), Liam is 1900/2600 (73%)
  assert.equal(sorted[0].member.name, 'Noah');
  assert.equal(sorted[1].member.name, 'Arthur');
  assert.equal(sorted[2].member.name, 'Maya');
  assert.equal(sorted[3].member.name, 'Liam');
});

test('gentle streak counts consecutive days at >= 80% of daily goal', () => {
  const fixedNow = new Date('2026-12-22T15:00:00');
  const state = createSeedState(fixedNow);
  const maya = state.members.find((m) => m.id === 'mem_maya')!;
  const streak = computeGentleStreak(maya, state.logs, fixedNow);
  // Maya's seed ratios for yesterday..6 days ago are [0.95, 1.05, 0.88, 0.92, 0.84, 1.02, 0.72] -> 6 days
  assert.equal(streak, 6);

  const hhStreak = computeHouseholdStreak(state.members, state.logs, fixedNow);
  assert.ok(hhStreak >= 1);
});

test('daily series returns exact requested window with target overlay data', () => {
  const fixedNow = new Date('2026-12-22T15:00:00');
  const state = createSeedState(fixedNow);
  const maya = state.members.find((m) => m.id === 'mem_maya')!;

  const s7 = getDailySeries(maya, state.logs, 7, fixedNow);
  const s30 = getDailySeries(maya, state.logs, 30, fixedNow);
  assert.equal(s7.length, 7);
  assert.equal(s30.length, 30);
  assert.equal(s7[6].isToday, true);
  assert.equal(s7[6].goalMl, 2200);
});

test('progress and CSV export reflect active logs accurately', () => {
  const fixedNow = new Date('2026-12-22T15:00:00');
  const state = createSeedState(fixedNow);
  const noah = state.members.find((m) => m.id === 'mem_noah')!;
  const progress = getMemberProgress(noah, state.logs, '2026-12-22');

  assert.equal(progress.totalMl, 550);
  assert.equal(progress.remainingMl, 750);
  assert.equal(progress.percentage, 42);

  const csv = exportLogsToCsv(state);
  assert.ok(csv.startsWith('log_id,day,logged_at,member_name'));
  assert.ok(csv.includes('"Maya"'));
  assert.ok(csv.includes('"Noah"'));
});
