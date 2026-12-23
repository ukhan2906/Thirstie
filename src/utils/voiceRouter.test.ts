import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../data/seedData';
import { parseDeepLinkUri, parseVoicePhrase } from './voiceRouter';

const state = createSeedState(new Date('2026-12-22T15:00:00'));

test('parses natural glass logging command for a specific household member', () => {
  const result = parseVoicePhrase(
    'Log 1 glass of water for Noah in Thirstie',
    state.members,
    state.containers,
    'mem_maya'
  );
  assert.equal(result.action, 'log_water');
  assert.equal(result.memberName, 'Noah');
  assert.equal(result.amountMl, 250);
  assert.equal(result.drinkType, 'water');
  assert.ok(result.deepLinkUri.startsWith('thirstie://log-water?member=noah&amount=250'));
});

test('parses explicit ml and oz phrases including drink modifiers', () => {
  const mlCmd = parseVoicePhrase(
    'Add 500ml of water for me',
    state.members,
    state.containers,
    'mem_maya'
  );
  assert.equal(mlCmd.action, 'log_water');
  assert.equal(mlCmd.memberName, 'Maya');
  assert.equal(mlCmd.amountMl, 500);

  const ozCmd = parseVoicePhrase(
    'Add 12 oz of tea for Arthur',
    state.members,
    state.containers,
    'mem_maya'
  );
  assert.equal(ozCmd.action, 'log_water');
  assert.equal(ozCmd.memberName, 'Arthur');
  assert.equal(ozCmd.displayUnit, 'oz');
  assert.equal(ozCmd.amountMl, 355);
  assert.equal(ozCmd.drinkType, 'tea');
});

test('parses intake query and undo phrases', () => {
  const queryCmd = parseVoicePhrase(
    'How much water has Liam had today?',
    state.members,
    state.containers,
    'mem_maya'
  );
  assert.equal(queryCmd.action, 'query_intake');
  assert.equal(queryCmd.memberName, 'Liam');
  assert.equal(queryCmd.deepLinkUri, 'thirstie://query-intake?member=liam');

  const undoCmd = parseVoicePhrase(
    'Undo my last water log',
    state.members,
    state.containers,
    'mem_maya'
  );
  assert.equal(undoCmd.action, 'undo_last');
  assert.equal(undoCmd.memberName, 'Maya');
  assert.equal(undoCmd.deepLinkUri, 'thirstie://undo-last?member=maya');
});

test('parses raw thirstie:// deep links from native Siri and Android bridges', () => {
  const parsed = parseDeepLinkUri(
    'thirstie://log-water?member=arthur&amount=10&unit=oz&drink=electrolytes',
    state.members,
    'mem_maya'
  );
  assert.equal(parsed.action, 'log_water');
  assert.equal(parsed.memberName, 'Arthur');
  assert.equal(parsed.amountMl, 296);
  assert.equal(parsed.drinkType, 'electrolytes');
});
