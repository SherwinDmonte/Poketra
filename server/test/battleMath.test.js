const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateDamage,
  getTypeEffectiveness,
} = require('../services/battleMath');

test('type effectiveness combines both defender types', () => {
  assert.equal(getTypeEffectiveness('fire', ['grass', 'steel']), 4);
  assert.equal(getTypeEffectiveness('electric', ['water', 'ground']), 0);
  assert.equal(getTypeEffectiveness('normal', ['water']), 1);
});

test('damage includes STAB, effectiveness, and immunity', () => {
  const neutral = calculateDamage({
    attack: 50,
    movePower: 40,
    defense: 50,
    moveType: 'fire',
    random: () => 1,
  });
  const boosted = calculateDamage({
    attack: 50,
    movePower: 40,
    defense: 50,
    moveType: 'fire',
    attackerTypes: ['fire'],
    defenderTypes: ['grass'],
    random: () => 1,
  });
  const immune = calculateDamage({
    attack: 50,
    movePower: 40,
    defense: 50,
    moveType: 'ground',
    defenderTypes: ['flying'],
    random: () => 1,
  });

  assert.equal(neutral.damage, 8);
  assert.equal(boosted.damage, 24);
  assert.deepEqual(
    { damage: immune.damage, effectiveness: immune.effectiveness },
    { damage: 0, effectiveness: 0 },
  );
});
