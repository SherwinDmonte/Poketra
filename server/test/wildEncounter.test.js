const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateCatchChance,
  calculateWeakenDamage,
  getBallConfig,
  normalizeSessionId,
  rollPercentage,
} = require('../utils/wildEncounter');

test('wild session identifiers accept tab-safe IDs and reject malformed input', () => {
  assert.equal(
    normalizeSessionId('3be215b0-2352-4b86-b821-fd6dace9a193'),
    '3be215b0-2352-4b86-b821-fd6dace9a193',
  );
  assert.equal(normalizeSessionId('tab_made_for_one_browser_tab'), 'tab_made_for_one_browser_tab');
  assert.equal(normalizeSessionId('too-short'), null);
  assert.equal(normalizeSessionId('invalid session identifier!'), null);
  assert.equal(normalizeSessionId(['duplicated', 'header']), null);
});

test('capture chance applies HP pressure, ball bonuses, and safety bounds', () => {
  assert.equal(calculateCatchChance({ hp: 100, maxHp: 100 }, 0), 10);
  assert.equal(calculateCatchChance({ hp: 50, maxHp: 100 }, 20), 70);
  assert.equal(calculateCatchChance({ hp: 1, maxHp: 100 }, 40), 95);
  assert.throws(() => calculateCatchChance({ hp: 1, maxHp: 0 }), /valid encounter HP/);
});

test('capture and weaken rolls can be deterministic without changing production randomness', () => {
  assert.equal(rollPercentage(() => 0.42), 42);
  assert.equal(rollPercentage(() => 5), 99.9999);
  assert.equal(calculateWeakenDamage(100, () => 0), 15);
  assert.equal(calculateWeakenDamage(100, () => 0.5), 22);
});

test('ball configuration rejects unknown inventory keys', () => {
  assert.deepEqual(getBallConfig('greatball'), { key: 'greatball', bonus: 20 });
  assert.equal(getBallConfig('masterball'), null);
});
