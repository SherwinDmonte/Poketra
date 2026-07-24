const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getDailyRewardPreview,
  rollDailyReward,
} = require('../config/dailyReward');

test('daily reward preview describes the full authoritative range', () => {
  const preview = getDailyRewardPreview();

  assert.deepEqual(preview.coins, {
    minimum: 100,
    maximum: 150,
    bonusChance: 0.3,
  });
  assert.deepEqual(preview.guaranteedItems, [
    { key: 'pokeball', label: 'Capture Orbs', quantity: 3 },
  ]);
  assert.equal(preview.chanceItems[0].chance, 0.2);
});

test('daily reward roll uses the configured guaranteed and bonus rewards', () => {
  const rolls = [0.1, 0.2];
  const reward = rollDailyReward(() => rolls.shift());

  assert.deepEqual(reward, {
    coins: 150,
    items: { pokeball: 3, rarecandy: 1 },
  });
});

test('daily reward roll omits chance rewards when rolls miss', () => {
  const reward = rollDailyReward(() => 0.99);

  assert.deepEqual(reward, {
    coins: 100,
    items: { pokeball: 3 },
  });
});
