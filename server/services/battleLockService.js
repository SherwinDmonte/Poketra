const ActiveBattle = require('../models/ActiveBattle');
const Pokemon = require('../models/Pokemon');
const {
  clampBattleHp,
  getCompletedExpiry,
} = require('./battleSession');

function withSession(query, session) {
  return session ? query.session(session) : query;
}

/**
 * Reconcile a Pokémon's denormalized battle lock before another transactional
 * feature attempts to mutate it. A lock is authoritative only while its
 * referenced battle exists, is active/ongoing, and has not logically expired.
 */
async function reconcilePokemonBattleLock({
  pokemonId,
  ownerId,
  session,
  now = new Date(),
}) {
  const pokemon = await withSession(
    Pokemon.findOne({ _id: pokemonId, owner: ownerId }).select(
      'activeBattle maxHp',
    ),
    session,
  );

  if (!pokemon) {
    return { exists: false, locked: false, cleared: false };
  }
  if (!pokemon.activeBattle) {
    return { exists: true, locked: false, cleared: false };
  }

  const battleId = pokemon.activeBattle;
  const battle = await withSession(
    ActiveBattle.findOne({
      _id: battleId,
      owner: ownerId,
    }).select('active status expiresAt player.dbId player.hp'),
    session,
  );

  if (
    battle?.active &&
    battle.status === 'ongoing' &&
    battle.expiresAt > now
  ) {
    return { exists: true, locked: true, cleared: false, battleId };
  }

  await ActiveBattle.updateOne(
    {
      _id: battleId,
      owner: ownerId,
      active: true,
    },
    {
      $set: {
        active: false,
        status: 'expired',
        purgeAt: getCompletedExpiry(now),
      },
      $unset: { actionLock: 1 },
    },
    session ? { session } : undefined,
  );

  const releaseResult = await Pokemon.updateOne(
    {
      _id: pokemonId,
      owner: ownerId,
      activeBattle: battleId,
    },
    {
      $set: {
        activeBattle: null,
        ...(battle?.player?.dbId?.equals(pokemonId) &&
        ['ongoing', 'expired'].includes(battle.status)
          ? { hp: clampBattleHp(battle.player.hp, pokemon.maxHp) }
          : {}),
      },
    },
    session ? { session } : undefined,
  );

  return {
    exists: true,
    locked: false,
    cleared: releaseResult.modifiedCount === 1,
    battleId,
  };
}

async function reconcileOwnerBattleLocks({
  ownerId,
  session,
  now = new Date(),
}) {
  const lockedPokemon = await withSession(
    Pokemon.find({
      owner: ownerId,
      activeBattle: { $ne: null },
    }).select('_id'),
    session,
  );

  for (const pokemon of lockedPokemon) {
    await reconcilePokemonBattleLock({
      pokemonId: pokemon._id,
      ownerId,
      session,
      now,
    });
  }
}

module.exports = {
  reconcileOwnerBattleLocks,
  reconcilePokemonBattleLock,
};
