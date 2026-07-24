const crypto = require('node:crypto');
const mongoose = require('mongoose');
const ActiveBattle = require('../models/ActiveBattle');
const BattleLog = require('../models/BattleLog');
const Pokemon = require('../models/Pokemon');
const User = require('../models/User');
const {
  reconcilePokemonBattleLock,
} = require('../services/battleLockService');
const { calculateDamage } = require('../services/battleMath');
const {
  applyPokemonExperience,
  buildActionClaimFilter,
  clampBattleHp,
  chooseEnemyMove,
  consumeMovePp,
  createBattleMoves,
  getActionLockExpiry,
  getActiveExpiry,
  getActivePurgeAt,
  getCompletedExpiry,
} = require('../services/battleSession');
const { checkAndEvolve } = require('../services/evolutionService');
const {
  fetchPokemon,
  getRandomPokemonId,
} = require('../services/pokeApiService');
const {
  generateQuests,
  incrementQuestProgress,
} = require('../services/questService');
const {
  createHttpError,
  runTransaction,
} = require('../utils/runTransaction');

const ZERO_REWARDS = Object.freeze({ xp: 0, pokemonXp: 0, coins: 0 });

function toPlain(value) {
  return value?.toObject ? value.toObject() : value;
}

function serializeCombatant(combatant) {
  const value = toPlain(combatant) || {};
  return {
    ...value,
    dbId: value.dbId ? value.dbId.toString() : null,
    moves: (value.moves || []).map((move) => ({ ...toPlain(move) })),
  };
}

function getSettlementEvolution(battle) {
  const evolution = toPlain(battle.settlement?.evolution);
  return evolution?.from && evolution?.to
    ? { from: evolution.from, to: evolution.to }
    : null;
}

function serializeBattle(battle, { resumed = false, log } = {}) {
  const value = toPlain(battle);
  const result = value.settlement?.result || null;
  const serializedLog = (log ?? value.log ?? []).map((entry) => ({
    ...toPlain(entry),
  }));

  return {
    battleId: value._id.toString(),
    status: result || 'ongoing',
    player: serializeCombatant(value.player),
    enemy: serializeCombatant(value.enemy),
    turn: value.turns,
    turns: value.turns,
    log: serializedLog,
    revision: value.revision,
    resumed,
    ...(result
      ? {
          rewards: toPlain(value.settlement.rewards) || { ...ZERO_REWARDS },
          evolution: getSettlementEvolution(value),
        }
      : {}),
  };
}

function getFinalTurnLog(battle) {
  const value = toPlain(battle);
  return (value.log || []).filter((entry) => entry.turn === value.turns);
}

async function expireStaleBattles(ownerId, now = new Date()) {
  const staleBattles = await ActiveBattle.find(
    {
      owner: ownerId,
      active: true,
      expiresAt: { $lte: now },
    },
  ).select('_id');

  for (const battle of staleBattles) {
    await expireBattleSession(battle._id, ownerId, now);
  }
}

async function expireBattleSession(battleId, ownerId, now = new Date()) {
  return runTransaction(async (session) => {
    const battle = await ActiveBattle.findOneAndUpdate(
      {
        _id: battleId,
        owner: ownerId,
        active: true,
        expiresAt: { $lte: now },
      },
      {
        $set: {
          active: false,
          status: 'expired',
          purgeAt: getCompletedExpiry(now),
        },
        $unset: { actionLock: 1 },
      },
      { new: true, session },
    );

    if (!battle) return false;

    const pokemon = await Pokemon.findOne({
      _id: battle.player.dbId,
      owner: ownerId,
      activeBattle: battle._id,
    }).session(session);

    if (pokemon) {
      pokemon.hp = clampBattleHp(battle.player.hp, pokemon.maxHp);
      pokemon.activeBattle = null;
      await pokemon.save({ session });
    }
    return true;
  });
}

async function findCurrentBattle(ownerId, now = new Date()) {
  await expireStaleBattles(ownerId, now);
  return ActiveBattle.findOne({
    owner: ownerId,
    active: true,
    status: 'ongoing',
    expiresAt: { $gt: now },
  });
}

function buildPlayerSnapshot(pokemon) {
  return {
    dbId: pokemon._id,
    pokedexId: pokemon.pokedexId,
    name: pokemon.nickname || pokemon.name,
    level: pokemon.level,
    hp: pokemon.hp,
    maxHp: pokemon.maxHp,
    attack: pokemon.attack,
    defense: pokemon.defense,
    speed: pokemon.speed,
    types: pokemon.types,
    moves: createBattleMoves(pokemon.moves),
    sprite: pokemon.sprite,
    spriteback: pokemon.spriteback,
  };
}

function buildEnemySnapshot(enemyData, enemyLevel) {
  const multiplier = 0.3 + (enemyLevel / 50) * 0.7;
  const hp = Math.floor(enemyData.stats.hp * multiplier) + 15;

  return {
    pokedexId: enemyData.pokedexId,
    name: enemyData.name,
    level: enemyLevel,
    hp,
    maxHp: hp,
    attack: Math.floor(enemyData.stats.attack * multiplier) + 5,
    defense: Math.floor(enemyData.stats.defense * multiplier) + 5,
    speed: Math.floor(enemyData.stats.speed * multiplier) + 5,
    types: enemyData.types,
    moves: createBattleMoves(enemyData.moves),
    sprite: enemyData.sprite,
    spriteback: enemyData.spriteback,
  };
}

function createTurnEntry({
  attacker,
  move,
  target,
  damage,
  effectiveness,
  stab,
  turn,
}) {
  return {
    turn,
    attacker,
    move: move.name,
    damage,
    targetHp: target.hp,
    targetMaxHp: target.maxHp,
    effectiveness,
    stab,
  };
}

function performAttack({ attackerKey, attacker, target, move, turn }) {
  if (!move.isFallback && !consumeMovePp(move)) {
    throw createHttpError(409, `${move.name} has no PP remaining`);
  }

  const { damage, effectiveness, stab } = calculateDamage({
    attack: attacker.attack,
    movePower: move.power,
    defense: target.defense,
    moveType: move.type,
    attackerTypes: attacker.types,
    defenderTypes: target.types,
  });

  target.hp = Math.max(0, target.hp - damage);
  return createTurnEntry({
    attacker: attackerKey,
    move,
    target,
    damage,
    effectiveness,
    stab,
    turn,
  });
}

async function releaseActionLock(ownerId, battleId, token) {
  if (!token) return;
  await ActiveBattle.updateOne(
    {
      _id: battleId,
      owner: ownerId,
      'actionLock.token': token,
    },
    { $unset: { actionLock: 1 } },
  );
}

async function claimBattleAction(ownerId, battleId, revision) {
  if (!battleId || !mongoose.isValidObjectId(battleId)) {
    throw createHttpError(400, 'A valid battleId is required');
  }
  if (!Number.isSafeInteger(revision) || revision < 0) {
    throw createHttpError(400, 'A valid battle revision is required');
  }

  const now = new Date();
  const token = crypto.randomUUID();
  const battle = await ActiveBattle.findOneAndUpdate(
    buildActionClaimFilter({ battleId, ownerId, revision, now }),
    {
      $set: {
        actionLock: {
          token,
          expiresAt: getActionLockExpiry(now),
        },
      },
    },
    { new: true },
  );

  if (battle) return { battle, token, completed: false };

  const existing = await ActiveBattle.findOne({
    _id: battleId,
    owner: ownerId,
  });

  if (!existing) {
    throw createHttpError(404, 'Battle session not found');
  }

  if (existing.status === 'completed' && existing.settlement?.result) {
    return { battle: existing, token: null, completed: true };
  }

  if (existing.expiresAt <= now || existing.status === 'expired') {
    await expireBattleSession(existing._id, ownerId, now);
    throw createHttpError(410, 'This battle session expired');
  }

  if (existing.revision !== revision) {
    throw createHttpError(
      409,
      'This battle state is newer than the command. The arena must resynchronize.',
    );
  }

  throw createHttpError(
    409,
    'Another battle command is already being resolved. Please retry.',
  );
}

async function ensurePlayerAvailable(ownerId, playerId, battleId) {
  const available = await Pokemon.exists({
    _id: playerId,
    owner: ownerId,
    activeBattle: battleId,
    listedForSale: { $ne: true },
  });
  if (!available) {
    throw createHttpError(
      409,
      'Recall this Pokémon from the marketplace before continuing the battle.',
    );
  }
}

async function finalizeBattle({
  ownerId,
  battleState,
  actionToken,
  result,
}) {
  const now = new Date();
  const rewards =
    result === 'win'
      ? {
          xp: 30 + battleState.enemy.level * 3,
          pokemonXp: 20 + battleState.enemy.level * 2,
          coins: 15 + battleState.enemy.level * 2,
        }
      : { ...ZERO_REWARDS };

  return runTransaction(async (session) => {
    const storedBattle = await ActiveBattle.findOne({
      _id: battleState._id,
      owner: ownerId,
      active: true,
      status: 'ongoing',
      revision: battleState.revision,
      'actionLock.token': actionToken,
    }).session(session);

    if (!storedBattle) {
      const completedBattle = await ActiveBattle.findOne({
        _id: battleState._id,
        owner: ownerId,
        status: 'completed',
      }).session(session);
      if (completedBattle?.settlement?.result) return completedBattle;
      throw createHttpError(
        409,
        'The battle state changed before settlement. Refresh and retry.',
      );
    }

    const dbPokemon = await Pokemon.findOne({
      _id: battleState.player.dbId,
      owner: ownerId,
      activeBattle: storedBattle._id,
      listedForSale: { $ne: true },
    }).session(session);
    if (!dbPokemon) {
      throw createHttpError(
        409,
        'The battling Pokémon is no longer available to this trainer.',
      );
    }

    let evolution = null;
    dbPokemon.activeBattle = null;

    if (result === 'win' || result === 'loss') {
      const user = await User.findById(ownerId).session(session);
      if (!user) throw createHttpError(404, 'Trainer not found');

      if (result === 'win') {
        user.trainerXP += rewards.xp;
        user.trainerLevel = Math.floor(user.trainerXP / 100) + 1;
        user.coins += rewards.coins;
        user.battleWins += 1;

        const progression = applyPokemonExperience(
          dbPokemon,
          rewards.pokemonXp,
        );
        dbPokemon.xp = progression.xp;
        dbPokemon.level = progression.level;
        dbPokemon.maxHp = progression.maxHp;
        dbPokemon.attack = progression.attack;
        dbPokemon.defense = progression.defense;
        dbPokemon.speed = progression.speed;
        dbPokemon.hp = Math.min(battleState.player.hp, dbPokemon.maxHp);

        await user.save({ session });
        await dbPokemon.save({ session });
        await incrementQuestProgress(ownerId, 'battle_win', 1, {
          session,
        });

        if (progression.levelsGained > 0) {
          const evolutionResult = await checkAndEvolve(dbPokemon, { session });
          if (evolutionResult.evolved) {
            evolution = {
              from: evolutionResult.from,
              to: evolutionResult.to,
            };
          }
        }
      } else {
        user.battleLosses += 1;
        dbPokemon.hp = 0;
        await user.save({ session });
        await dbPokemon.save({ session });
      }
    } else {
      dbPokemon.hp = Math.max(
        0,
        Math.min(battleState.player.hp, dbPokemon.maxHp),
      );
      await dbPokemon.save({ session });
    }

    await BattleLog.create(
      [
        {
          battle: storedBattle._id,
          trainer: ownerId,
          playerPokemon: {
            pokedexId: battleState.player.pokedexId,
            name: battleState.player.name,
            level: battleState.player.level,
            sprite: battleState.player.sprite,
          },
          enemyPokemon: {
            pokedexId: battleState.enemy.pokedexId,
            name: battleState.enemy.name,
            level: battleState.enemy.level,
            sprite: battleState.enemy.sprite,
          },
          result,
          rewards,
          turns: battleState.turns,
        },
      ],
      { session },
    );

    storedBattle.player = battleState.player;
    storedBattle.enemy = battleState.enemy;
    storedBattle.turns = battleState.turns;
    storedBattle.log = battleState.log;
    storedBattle.status = 'completed';
    storedBattle.active = false;
    storedBattle.revision += 1;
    storedBattle.actionLock = { token: null, expiresAt: null };
    storedBattle.settlement = {
      result,
      rewards,
      evolution: evolution || { from: null, to: null },
      finalizedAt: now,
    };
    storedBattle.expiresAt = getCompletedExpiry(now);
    storedBattle.purgeAt = storedBattle.expiresAt;
    await storedBattle.save({ session });

    return storedBattle;
  });
}

// @desc    Resume the trainer's active battle
// @route   GET /api/battle/active
const getActiveBattle = async (req, res) => {
  try {
    const battle = await findCurrentBattle(req.user._id);
    res.json({
      battle: battle ? serializeBattle(battle, { resumed: true }) : null,
    });
  } catch (error) {
    console.error('Get active battle error:', error);
    res.status(500).json({ message: 'Failed to fetch the active battle' });
  }
};

// @desc    Start a battle with a wild Pokémon or resume the current session
// @route   POST /api/battle/start
const startBattle = async (req, res) => {
  try {
    const existingBattle = await findCurrentBattle(req.user._id);
    if (existingBattle) {
      return res.json(serializeBattle(existingBattle, { resumed: true }));
    }

    const { pokemonId } = req.body;
    if (!pokemonId || !mongoose.isValidObjectId(pokemonId)) {
      return res.status(400).json({ message: 'A valid Pokémon is required' });
    }

    const playerPokemon = await Pokemon.findOne({
      _id: pokemonId,
      owner: req.user._id,
    });

    if (!playerPokemon) {
      return res
        .status(404)
        .json({ message: 'Pokémon not found in your collection' });
    }

    if (playerPokemon.listedForSale) {
      return res.status(409).json({
        message:
          'Recall this Pokémon from the marketplace before entering battle.',
      });
    }

    if (playerPokemon.hp <= 0) {
      return res
        .status(400)
        .json({ message: 'This Pokémon has fainted! Heal it first.' });
    }

    await generateQuests(req.user._id);

    const enemyData = await fetchPokemon(getRandomPokemonId());
    const playerLevel = Math.max(1, Math.min(100, playerPokemon.level));
    const minLevel = Math.max(1, playerLevel - 3);
    const maxLevel = Math.min(100, playerLevel + 3);
    const enemyLevel =
      Math.floor(Math.random() * (maxLevel - minLevel + 1)) + minLevel;

    let battle;
    try {
      const battleId = new mongoose.Types.ObjectId();
      const expiresAt = getActiveExpiry();
      battle = await runTransaction(async (session) => {
        await reconcilePokemonBattleLock({
          pokemonId,
          ownerId: req.user._id,
          session,
        });

        const claimedPokemon = await Pokemon.findOneAndUpdate(
          {
            _id: pokemonId,
            owner: req.user._id,
            hp: { $gt: 0 },
            listedForSale: { $ne: true },
            activeBattle: null,
          },
          { $set: { activeBattle: battleId } },
          { new: true, session },
        );

        if (!claimedPokemon) {
          const currentPokemon = await Pokemon.findOne({
            _id: pokemonId,
            owner: req.user._id,
          })
            .select('hp listedForSale activeBattle')
            .session(session);

          if (!currentPokemon) {
            throw createHttpError(
              404,
              'Pokémon not found in your collection',
            );
          }
          if (currentPokemon.listedForSale) {
            throw createHttpError(
              409,
              'Recall this Pokémon from the marketplace before entering battle.',
            );
          }
          if (currentPokemon.activeBattle) {
            throw createHttpError(
              409,
              'This Pokémon is already assigned to an active battle.',
            );
          }
          throw createHttpError(
            400,
            'This Pokémon has fainted! Heal it first.',
          );
        }

        const createdBattle = new ActiveBattle({
          _id: battleId,
          owner: req.user._id,
          player: buildPlayerSnapshot(claimedPokemon),
          enemy: buildEnemySnapshot(enemyData, enemyLevel),
          expiresAt,
          purgeAt: getActivePurgeAt(),
        });
        await createdBattle.save({ session });
        return createdBattle;
      });
    } catch (error) {
      if (error?.code !== 11000) throw error;
      battle = await findCurrentBattle(req.user._id);
      if (!battle) throw error;
      return res.json(serializeBattle(battle, { resumed: true }));
    }

    res.status(201).json(serializeBattle(battle));
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('Start battle error:', error);
    res.status(500).json({ message: 'Failed to start battle' });
  }
};

// @desc    Execute one guarded battle turn
// @route   POST /api/battle/turn
const executeTurn = async (req, res) => {
  let claim = null;

  try {
    const { battleId, moveIndex, revision } = req.body;
    if (!Number.isInteger(moveIndex)) {
      throw createHttpError(400, 'A valid moveIndex is required');
    }

    claim = await claimBattleAction(req.user._id, battleId, revision);
    if (claim.completed) {
      return res.json(
        serializeBattle(claim.battle, {
          log: getFinalTurnLog(claim.battle),
        }),
      );
    }

    const battle = claim.battle.toObject();
    const playerMove = battle.player.moves[moveIndex];
    if (!playerMove) throw createHttpError(400, 'Invalid move');
    if (playerMove.currentPp <= 0) {
      throw createHttpError(409, `${playerMove.name} has no PP remaining`);
    }

    await ensurePlayerAvailable(
      req.user._id,
      battle.player.dbId,
      battle._id,
    );

    battle.turns += 1;
    const turnLog = [];
    const enemyMove = chooseEnemyMove(battle.enemy.moves);
    const playerFirst = battle.player.speed >= battle.enemy.speed;

    if (playerFirst) {
      turnLog.push(
        performAttack({
          attackerKey: 'player',
          attacker: battle.player,
          target: battle.enemy,
          move: playerMove,
          turn: battle.turns,
        }),
      );

      if (battle.enemy.hp > 0) {
        turnLog.push(
          performAttack({
            attackerKey: 'enemy',
            attacker: battle.enemy,
            target: battle.player,
            move: enemyMove,
            turn: battle.turns,
          }),
        );
      }
    } else {
      turnLog.push(
        performAttack({
          attackerKey: 'enemy',
          attacker: battle.enemy,
          target: battle.player,
          move: enemyMove,
          turn: battle.turns,
        }),
      );

      if (battle.player.hp > 0) {
        turnLog.push(
          performAttack({
            attackerKey: 'player',
            attacker: battle.player,
            target: battle.enemy,
            move: playerMove,
            turn: battle.turns,
          }),
        );
      }
    }

    battle.log = [...(battle.log || []), ...turnLog];

    const result =
      battle.enemy.hp <= 0 ? 'win' : battle.player.hp <= 0 ? 'loss' : null;

    if (result) {
      const completedBattle = await finalizeBattle({
        ownerId: req.user._id,
        battleState: battle,
        actionToken: claim.token,
        result,
      });
      claim.token = null;
      return res.json(serializeBattle(completedBattle, { log: turnLog }));
    }

    const actionNow = new Date();
    const updatedBattle = await ActiveBattle.findOneAndUpdate(
      {
        _id: battle._id,
        owner: req.user._id,
        active: true,
        status: 'ongoing',
        revision: battle.revision,
        'actionLock.token': claim.token,
      },
      {
        $set: {
          player: battle.player,
          enemy: battle.enemy,
          turns: battle.turns,
          expiresAt: getActiveExpiry(actionNow),
          purgeAt: getActivePurgeAt(actionNow),
        },
        $push: { log: { $each: turnLog } },
        $inc: { revision: 1 },
        $unset: { actionLock: 1 },
      },
      { new: true },
    );

    if (!updatedBattle) {
      throw createHttpError(
        409,
        'The battle changed before this turn could be saved. Refresh and retry.',
      );
    }

    claim.token = null;
    res.json(serializeBattle(updatedBattle, { log: turnLog }));
  } catch (error) {
    if (claim?.token) {
      try {
        await releaseActionLock(
          req.user._id,
          claim.battle._id,
          claim.token,
        );
      } catch (releaseError) {
        console.error('Release battle action lock error:', releaseError);
      }
    }

    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('Battle turn error:', error);
    res.status(500).json({ message: 'Failed to execute turn' });
  }
};

// @desc    Flee from one explicit battle session
// @route   POST /api/battle/flee
const fleeBattle = async (req, res) => {
  let claim = null;

  try {
    const { battleId, revision } = req.body;
    claim = await claimBattleAction(req.user._id, battleId, revision);
    if (claim.completed) {
      return res.json(
        serializeBattle(claim.battle, {
          log: getFinalTurnLog(claim.battle),
        }),
      );
    }

    const battle = claim.battle.toObject();
    await ensurePlayerAvailable(
      req.user._id,
      battle.player.dbId,
      battle._id,
    );

    const completedBattle = await finalizeBattle({
      ownerId: req.user._id,
      battleState: battle,
      actionToken: claim.token,
      result: 'fled',
    });
    claim.token = null;

    res.json(serializeBattle(completedBattle, { log: [] }));
  } catch (error) {
    if (claim?.token) {
      try {
        await releaseActionLock(
          req.user._id,
          claim.battle._id,
          claim.token,
        );
      } catch (releaseError) {
        console.error('Release flee lock error:', releaseError);
      }
    }

    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('Flee error:', error);
    res.status(500).json({ message: 'Failed to flee' });
  }
};

// @desc    Get recent battle history
// @route   GET /api/battle/history
const getBattleHistory = async (req, res) => {
  try {
    const logs = await BattleLog.find({ trainer: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(logs);
  } catch (error) {
    console.error('Battle history error:', error);
    res.status(500).json({ message: 'Failed to fetch battle history' });
  }
};

module.exports = {
  executeTurn,
  fleeBattle,
  getActiveBattle,
  getBattleHistory,
  startBattle,
};
