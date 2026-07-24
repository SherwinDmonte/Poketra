const test = require('node:test');
const assert = require('node:assert/strict');
const {
  applyPokemonExperience,
  buildActionClaimFilter,
  clampBattleHp,
  chooseEnemyMove,
  consumeMovePp,
  createBattleMove,
  createBattleMoves,
  getActiveExpiry,
  getActivePurgeAt,
  getPokemonXpThreshold,
} = require('../services/battleSession');

test('battle moves receive bounded current PP from their base PP', () => {
  assert.deepEqual(
    createBattleMove({
      name: 'ember',
      power: 40,
      type: 'fire',
      pp: 25,
    }),
    {
      name: 'ember',
      power: 40,
      type: 'fire',
      maxPp: 25,
      currentPp: 25,
    },
  );

  assert.equal(createBattleMove({ pp: 500 }).maxPp, 99);
  assert.equal(createBattleMoves([])[0].name, 'tackle');
});

test('move PP is consumed once and exhausted moves are rejected', () => {
  const move = createBattleMove({ name: 'spark', pp: 1 });

  assert.equal(consumeMovePp(move), true);
  assert.equal(move.currentPp, 0);
  assert.equal(consumeMovePp(move), false);
  assert.equal(move.currentPp, 0);
});

test('battle HP is clamped before an expired session is persisted', () => {
  assert.equal(clampBattleHp(18, 42), 18);
  assert.equal(clampBattleHp(-5, 42), 0);
  assert.equal(clampBattleHp(80, 42), 42);
  assert.equal(clampBattleHp(undefined, 42), 0);
});

test('enemy move choice excludes exhausted moves and has a safe fallback', () => {
  const moves = [
    createBattleMove({ name: 'empty', pp: 1, currentPp: 0 }),
    createBattleMove({ name: 'ready', pp: 2, currentPp: 2 }),
  ];

  assert.equal(chooseEnemyMove(moves, () => 0).name, 'ready');
  assert.equal(
    chooseEnemyMove(
      moves.map((move) => ({ ...move, currentPp: 0 })),
      () => 0,
    ).name,
    'struggle',
  );
});

test('Pokémon XP recomputes each level threshold and caps at level 100', () => {
  const progression = applyPokemonExperience(
    {
      level: 1,
      xp: 0,
      maxHp: 20,
      attack: 10,
      defense: 9,
      speed: 8,
    },
    75,
  );

  assert.equal(getPokemonXpThreshold(1), 25);
  assert.deepEqual(progression, {
    level: 3,
    xp: 0,
    maxHp: 26,
    attack: 12,
    defense: 11,
    speed: 10,
    levelsGained: 2,
  });

  const capped = applyPokemonExperience(
    {
      level: 99,
      xp: 2474,
      maxHp: 200,
      attack: 100,
      defense: 100,
      speed: 100,
    },
    1,
  );
  assert.equal(capped.level, 100);
  assert.equal(capped.xp, 0);
  assert.equal(capped.levelsGained, 1);
});

test('action claims are scoped to battle, owner, active state, and lock expiry', () => {
  const now = new Date('2026-07-24T12:00:00.000Z');
  const filter = buildActionClaimFilter({
    battleId: 'battle-id',
    ownerId: 'owner-id',
    revision: 4,
    now,
  });

  assert.equal(filter._id, 'battle-id');
  assert.equal(filter.owner, 'owner-id');
  assert.equal(filter.revision, 4);
  assert.equal(filter.active, true);
  assert.equal(filter.status, 'ongoing');
  assert.deepEqual(filter.expiresAt, { $gt: now });
  assert.deepEqual(filter.$or[2], {
    'actionLock.expiresAt': { $lte: now },
  });
});

test('active battle purge retention outlives logical session expiry', () => {
  const now = new Date('2026-07-24T12:00:00.000Z');
  assert.ok(getActivePurgeAt(now) > getActiveExpiry(now));
});
