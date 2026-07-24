const TYPE_CHART = require('../config/typeChart');

function getTypeEffectiveness(moveType = 'normal', defenderTypes = []) {
  const matchups = TYPE_CHART[moveType] || {};
  return defenderTypes.reduce(
    (multiplier, type) => multiplier * (matchups[type] ?? 1),
    1
  );
}

function calculateDamage({
  attack,
  movePower,
  defense,
  moveType = 'normal',
  attackerTypes = [],
  defenderTypes = [],
  random = Math.random,
}) {
  const effectiveness = getTypeEffectiveness(moveType, defenderTypes);
  const stab = attackerTypes.includes(moveType) ? 1.5 : 1;

  if (effectiveness === 0) {
    return { damage: 0, effectiveness, stab };
  }

  const base = (attack * movePower) / Math.max(defense, 1);
  const variance = 0.85 + random() * 0.15;
  const damage = Math.max(
    1,
    Math.floor(base * variance * 0.2 * effectiveness * stab)
  );

  return { damage, effectiveness, stab };
}

module.exports = { calculateDamage, getTypeEffectiveness };
