const DEFAULT_MOVE_PP = 20;
const MAX_MOVE_PP = 99;
const MAX_POKEMON_LEVEL = 100;
const ACTIVE_BATTLE_TTL_MS = 2 * 60 * 60 * 1000;
const COMPLETED_BATTLE_TTL_MS = 24 * 60 * 60 * 1000;
const ACTION_LOCK_MS = 30 * 1000;

function toSafeInteger(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function createBattleMove(move = {}) {
  const maxPp = toSafeInteger(
    move.maxPp ?? move.pp,
    DEFAULT_MOVE_PP,
    1,
    MAX_MOVE_PP,
  );
  const currentPp = toSafeInteger(
    move.currentPp,
    maxPp,
    0,
    maxPp,
  );

  return {
    name: String(move.name || 'tackle'),
    power: toSafeInteger(move.power, 40, 1, 999),
    type: String(move.type || 'normal').toLowerCase(),
    maxPp,
    currentPp,
  };
}

function createBattleMoves(moves = []) {
  const normalized = Array.isArray(moves)
    ? moves.slice(0, 4).map(createBattleMove)
    : [];

  return normalized.length > 0
    ? normalized
    : [createBattleMove({ name: 'tackle', power: 40, type: 'normal', pp: 35 })];
}

function consumeMovePp(move) {
  if (!move || !Number.isInteger(move.currentPp) || move.currentPp <= 0) {
    return false;
  }
  move.currentPp -= 1;
  return true;
}

function clampBattleHp(hp, maxHp) {
  const safeMaxHp = Math.max(1, Number(maxHp) || 1);
  const safeHp = Number.isFinite(Number(hp)) ? Number(hp) : 0;
  return Math.max(0, Math.min(safeMaxHp, Math.floor(safeHp)));
}

function chooseEnemyMove(moves = [], random = Math.random) {
  const available = moves.filter((move) => move.currentPp > 0);
  if (available.length === 0) {
    return {
      name: 'struggle',
      power: 50,
      type: 'normal',
      maxPp: 1,
      currentPp: 1,
      isFallback: true,
    };
  }

  const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0));
  return available[Math.floor(roll * available.length)];
}

function getPokemonXpThreshold(level) {
  return Math.max(1, Math.min(MAX_POKEMON_LEVEL, Number(level) || 1)) * 25;
}

function applyPokemonExperience(pokemon, earnedXp) {
  const next = {
    level: Math.max(
      1,
      Math.min(MAX_POKEMON_LEVEL, Number(pokemon.level) || 1),
    ),
    xp: Math.max(0, Number(pokemon.xp) || 0) + Math.max(0, Number(earnedXp) || 0),
    maxHp: Number(pokemon.maxHp) || 1,
    attack: Number(pokemon.attack) || 1,
    defense: Number(pokemon.defense) || 1,
    speed: Number(pokemon.speed) || 1,
    levelsGained: 0,
  };

  while (next.level < MAX_POKEMON_LEVEL) {
    const threshold = getPokemonXpThreshold(next.level);
    if (next.xp < threshold) break;

    next.xp -= threshold;
    next.level += 1;
    next.levelsGained += 1;
    next.maxHp += 3;
    next.attack += 1;
    next.defense += 1;
    next.speed += 1;
  }

  if (next.level >= MAX_POKEMON_LEVEL) {
    next.level = MAX_POKEMON_LEVEL;
    next.xp = 0;
  }

  return next;
}

function getActiveExpiry(now = new Date()) {
  return new Date(now.getTime() + ACTIVE_BATTLE_TTL_MS);
}

function getCompletedExpiry(now = new Date()) {
  return new Date(now.getTime() + COMPLETED_BATTLE_TTL_MS);
}

function getActivePurgeAt(now = new Date()) {
  return getCompletedExpiry(getActiveExpiry(now));
}

function getActionLockExpiry(now = new Date()) {
  return new Date(now.getTime() + ACTION_LOCK_MS);
}

function buildActionClaimFilter({
  battleId,
  ownerId,
  revision,
  now = new Date(),
}) {
  return {
    _id: battleId,
    owner: ownerId,
    revision,
    active: true,
    status: 'ongoing',
    expiresAt: { $gt: now },
    $or: [
      { 'actionLock.token': null },
      { 'actionLock.token': { $exists: false } },
      { 'actionLock.expiresAt': { $lte: now } },
    ],
  };
}

module.exports = {
  ACTION_LOCK_MS,
  ACTIVE_BATTLE_TTL_MS,
  COMPLETED_BATTLE_TTL_MS,
  MAX_POKEMON_LEVEL,
  applyPokemonExperience,
  buildActionClaimFilter,
  clampBattleHp,
  chooseEnemyMove,
  consumeMovePp,
  createBattleMove,
  createBattleMoves,
  getActionLockExpiry,
  getActiveExpiry,
  getActivePurgeAt,
  getCompletedExpiry,
  getPokemonXpThreshold,
};
