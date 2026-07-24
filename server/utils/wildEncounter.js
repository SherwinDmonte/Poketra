const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

const BALL_CONFIG = Object.freeze({
  pokeball: Object.freeze({ key: 'pokeball', bonus: 0 }),
  greatball: Object.freeze({ key: 'greatball', bonus: 20 }),
  ultraball: Object.freeze({ key: 'ultraball', bonus: 40 }),
});

function normalizeSessionId(value) {
  if (Array.isArray(value)) return null;
  const sessionId = String(value || '').trim();
  return SESSION_ID_PATTERN.test(sessionId) ? sessionId : null;
}

function getBallConfig(ballType) {
  return BALL_CONFIG[String(ballType || '').toLowerCase()] || null;
}

function calculateCatchChance(pokemon, ballBonus = 0) {
  const hp = Number(pokemon?.hp);
  const maxHp = Number(pokemon?.maxHp);
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || maxHp <= 0) {
    throw new TypeError('A valid encounter HP total is required');
  }

  const hpPercent = (Math.max(0, hp) / maxHp) * 100;
  return Math.min(95, Math.max(10, 100 - hpPercent + Number(ballBonus || 0)));
}

function rollPercentage(random = Math.random) {
  const value = Number(random());
  const normalized = Number.isFinite(value) ? Math.max(0, Math.min(value, 0.999999)) : 0;
  return normalized * 100;
}

function calculateWeakenDamage(maxHp, random = Math.random) {
  const total = Number(maxHp);
  if (!Number.isFinite(total) || total <= 0) {
    throw new TypeError('A valid maximum HP total is required');
  }

  const roll = rollPercentage(random) / 100;
  return Math.max(1, Math.floor(total * (0.15 + roll * 0.15)));
}

module.exports = {
  BALL_CONFIG,
  calculateCatchChance,
  calculateWeakenDamage,
  getBallConfig,
  normalizeSessionId,
  rollPercentage,
};
