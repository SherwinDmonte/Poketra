const mongoose = require('mongoose');
const Pokemon = require('../models/Pokemon');
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const WildEncounter = require('../models/WildEncounter');
const { fetchPokemon, getRandomPokemonId } = require('../services/pokeApiService');
const { incrementQuestProgress } = require('../services/questService');
const { createHttpError, runTransaction } = require('../utils/runTransaction');
const {
  calculateCatchChance,
  calculateWeakenDamage,
  getBallConfig,
  normalizeSessionId,
  rollPercentage,
} = require('../utils/wildEncounter');

const ENCOUNTER_TTL_MS = 30 * 60 * 1000;
const LOCK_TTL_MS = 60 * 1000;

function nextEncounterExpiry() {
  return new Date(Date.now() + ENCOUNTER_TTL_MS);
}

function readSessionId(req) {
  const sessionId = normalizeSessionId(req.get('x-poketra-session'));
  if (!sessionId) {
    throw createHttpError(400, 'A valid wild encounter session is required');
  }
  return sessionId;
}

function readEncounterId(req) {
  const encounterId = req.body?.encounterId;
  if (!mongoose.isObjectIdOrHexString(encounterId)) {
    throw createHttpError(400, 'A valid encounterId is required');
  }
  return encounterId;
}

function serializeEncounter(encounter, extra = {}) {
  const value = encounter.toObject ? encounter.toObject() : encounter;
  return {
    encounterId: String(value._id),
    ...value.pokemon,
    weakenedAttempts: value.weakenedAttempts,
    expiresAt: value.expiresAt,
    ...extra,
  };
}

function encounterLockFilter(encounter, ownerId, sessionId) {
  return {
    _id: encounter._id,
    owner: ownerId,
    sessionId,
    status: 'resolving',
    version: encounter.version,
  };
}

async function recoverExpiredLock(ownerId, sessionId) {
  const now = new Date();
  await WildEncounter.updateMany(
    {
      owner: ownerId,
      sessionId,
      status: 'resolving',
      lockExpiresAt: { $lte: now },
      expiresAt: { $gt: now },
    },
    {
      $set: { status: 'active', lockExpiresAt: null },
      $inc: { version: 1 },
    },
  );
}

async function findSessionEncounter(ownerId, sessionId) {
  const now = new Date();
  await WildEncounter.deleteMany({
    owner: ownerId,
    sessionId,
    expiresAt: { $lte: now },
  });
  await recoverExpiredLock(ownerId, sessionId);
  return WildEncounter.findOne({ owner: ownerId, sessionId });
}

async function lockEncounter(ownerId, sessionId, encounterId) {
  await recoverExpiredLock(ownerId, sessionId);

  const now = new Date();
  const encounter = await WildEncounter.findOneAndUpdate(
    {
      _id: encounterId,
      owner: ownerId,
      sessionId,
      status: 'active',
      expiresAt: { $gt: now },
    },
    {
      $set: {
        status: 'resolving',
        lockExpiresAt: new Date(Date.now() + LOCK_TTL_MS),
      },
      $inc: { version: 1 },
    },
    { new: true },
  );

  if (encounter) return encounter;

  const current = await WildEncounter.findOne({
    _id: encounterId,
    owner: ownerId,
    sessionId,
  });

  if (!current || current.expiresAt <= now) {
    if (current) await WildEncounter.deleteOne({ _id: current._id });
    throw createHttpError(404, 'This wild encounter is no longer active');
  }

  if (current.status === 'resolving') {
    throw createHttpError(409, 'Another action is already resolving for this encounter');
  }

  throw createHttpError(409, 'This wild encounter has already been resolved');
}

async function releaseEncounterLock(encounter, ownerId, sessionId) {
  if (!encounter) return;

  await WildEncounter.updateOne(
    encounterLockFilter(encounter, ownerId, sessionId),
    {
      $set: {
        status: 'active',
        lockExpiresAt: null,
        expiresAt: nextEncounterExpiry(),
      },
      $inc: { version: 1 },
    },
  );
}

function sendControllerError(res, error, fallbackMessage, context) {
  if (res.headersSent) return;

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error(`${context} error:`, error);
  }
  res.status(status).json({ message: error.status ? error.message : fallbackMessage });
}

async function getActiveEncounter(req, res) {
  try {
    const sessionId = readSessionId(req);
    const encounter = await findSessionEncounter(req.user._id, sessionId);

    if (!encounter) {
      return res.json(null);
    }

    if (encounter.status === 'resolving') {
      return res.status(409).json({
        message: 'The previous encounter action is still resolving. Try again in a moment.',
      });
    }

    if (encounter.status !== 'active') {
      await WildEncounter.deleteOne({ _id: encounter._id });
      return res.json(null);
    }

    return res.json(serializeEncounter(encounter, { resumed: true }));
  } catch (error) {
    return sendControllerError(
      res,
      error,
      'Failed to restore the active encounter',
      'Active encounter',
    );
  }
}

// @desc    Generate or resume a random wild pokemon encounter
// @route   GET /api/wild/encounter
async function getEncounter(req, res) {
  try {
    const ownerId = req.user._id;
    const sessionId = readSessionId(req);
    const existing = await findSessionEncounter(ownerId, sessionId);

    if (existing?.status === 'active') {
      return res.json(serializeEncounter(existing, { resumed: true }));
    }

    if (existing?.status === 'resolving') {
      throw createHttpError(409, 'The previous encounter action is still resolving');
    }

    if (existing) {
      await WildEncounter.deleteOne({ _id: existing._id });
    }

    const pokedexId = getRandomPokemonId();
    const pokeData = await fetchPokemon(pokedexId);
    const minLevel = 3;
    const maxLevel = Math.min(req.user.trainerLevel + 5, 50);
    const level = Math.floor(Math.random() * (maxLevel - minLevel + 1)) + minLevel;
    const levelMultiplier = 0.3 + (level / 50) * 0.7;
    const hp = Math.floor(pokeData.stats.hp * levelMultiplier) + 15;

    const pokemon = {
      pokedexId: pokeData.pokedexId,
      name: pokeData.name,
      level,
      hp,
      maxHp: hp,
      attack: Math.floor(pokeData.stats.attack * levelMultiplier) + 5,
      defense: Math.floor(pokeData.stats.defense * levelMultiplier) + 5,
      speed: Math.floor(pokeData.stats.speed * levelMultiplier) + 5,
      types: pokeData.types,
      moves: pokeData.moves,
      sprite: pokeData.sprite,
      spriteback: pokeData.spriteback,
    };

    let encounter;
    try {
      encounter = await WildEncounter.create({
        owner: ownerId,
        sessionId,
        pokemon,
        expiresAt: nextEncounterExpiry(),
      });
    } catch (error) {
      if (error.code !== 11000) throw error;

      encounter = await findSessionEncounter(ownerId, sessionId);
      if (!encounter || encounter.status !== 'active') {
        throw createHttpError(409, 'Another encounter request is already in progress');
      }
      return res.json(serializeEncounter(encounter, { resumed: true }));
    }

    return res.status(201).json(serializeEncounter(encounter, { resumed: false }));
  } catch (error) {
    return sendControllerError(res, error, 'Failed to generate encounter', 'Encounter');
  }
}

// @desc    Attempt to catch the wild pokemon
// @route   POST /api/wild/catch
async function catchPokemon(req, res) {
  let lockedEncounter;
  let sessionId;

  try {
    const ownerId = req.user._id;
    sessionId = readSessionId(req);
    const encounterId = readEncounterId(req);
    const ball = getBallConfig(req.body?.ballType);

    if (!ball) {
      throw createHttpError(400, 'Invalid ball type');
    }

    lockedEncounter = await lockEncounter(ownerId, sessionId, encounterId);
    const wild = lockedEncounter.pokemon;
    const catchChance = calculateCatchChance(wild, ball.bonus);
    const roll = rollPercentage();
    const caught = roll < catchChance;
    const fled = !caught && rollPercentage() < 20;
    const xpGain = 20 + wild.level * 2;
    const coinGain = 10 + wild.level;
    const lockFilter = encounterLockFilter(lockedEncounter, ownerId, sessionId);

    const outcome = await runTransaction(async (mongoSession) => {
      const encounterStillLocked = await WildEncounter.findOne(lockFilter).session(mongoSession);
      if (!encounterStillLocked) {
        throw createHttpError(409, 'This encounter action is no longer current');
      }

      const inventory = await Inventory.findOneAndUpdate(
        { owner: ownerId, [ball.key]: { $gt: 0 } },
        { $inc: { [ball.key]: -1 } },
        { new: true, session: mongoSession },
      );

      if (!inventory) {
        throw createHttpError(
          400,
          `No ${req.body.ballType}s left! Buy more from the Shop.`,
        );
      }

      if (caught) {
        const [pokemon] = await Pokemon.create(
          [
            {
              owner: ownerId,
              pokedexId: wild.pokedexId,
              name: wild.name,
              level: wild.level,
              xp: 0,
              hp: wild.hp,
              maxHp: wild.maxHp,
              attack: wild.attack,
              defense: wild.defense,
              speed: wild.speed,
              types: wild.types,
              moves: wild.moves,
              sprite: wild.sprite,
              spriteback: wild.spriteback,
              isStarter: false,
            },
          ],
          { session: mongoSession },
        );

        const user = await User.findById(ownerId).session(mongoSession);
        if (!user) {
          throw createHttpError(401, 'Trainer session no longer exists');
        }

        user.trainerXP += xpGain;
        user.trainerLevel = Math.floor(user.trainerXP / 100) + 1;
        user.coins += coinGain;
        await user.save({ session: mongoSession });

        await incrementQuestProgress(ownerId, 'catch', 1, {
          session: mongoSession,
        });

        const resolved = await WildEncounter.deleteOne(lockFilter, { session: mongoSession });
        if (resolved.deletedCount !== 1) {
          throw createHttpError(409, 'This encounter was already resolved');
        }

        return {
          inventory,
          pokemon,
          user: {
            trainerXP: user.trainerXP,
            trainerLevel: user.trainerLevel,
            coins: user.coins,
          },
        };
      }

      if (fled) {
        const resolved = await WildEncounter.deleteOne(lockFilter, { session: mongoSession });
        if (resolved.deletedCount !== 1) {
          throw createHttpError(409, 'This encounter was already resolved');
        }
      } else {
        const unlocked = await WildEncounter.updateOne(
          lockFilter,
          {
            $set: {
              status: 'active',
              lockExpiresAt: null,
              expiresAt: nextEncounterExpiry(),
            },
            $inc: { version: 1 },
          },
          { session: mongoSession },
        );
        if (unlocked.modifiedCount !== 1) {
          throw createHttpError(409, 'This encounter action is no longer current');
        }
      }

      return { inventory };
    });

    if (caught) {
      return res.json({
        caught: true,
        encounterId,
        pokemon: outcome.pokemon,
        catchChance: Math.round(catchChance),
        roll: Math.round(roll),
        rewards: { xp: xpGain, coins: coinGain },
        inventory: outcome.inventory,
        user: outcome.user,
      });
    }

    return res.json({
      caught: false,
      fled,
      encounterId,
      catchChance: Math.round(catchChance),
      roll: Math.round(roll),
      inventory: outcome.inventory,
    });
  } catch (error) {
    try {
      await releaseEncounterLock(lockedEncounter, req.user._id, sessionId);
    } catch (unlockError) {
      console.error('Catch unlock error:', unlockError);
    }
    return sendControllerError(res, error, 'Failed to catch Pokémon', 'Catch');
  }
}

// @desc    Run from a specific encounter
// @route   POST /api/wild/run
async function runFromEncounter(req, res) {
  try {
    const ownerId = req.user._id;
    const sessionId = readSessionId(req);
    const encounterId = readEncounterId(req);
    await recoverExpiredLock(ownerId, sessionId);

    const removed = await WildEncounter.findOneAndDelete({
      _id: encounterId,
      owner: ownerId,
      sessionId,
      status: 'active',
      expiresAt: { $gt: new Date() },
    });

    if (!removed) {
      const current = await WildEncounter.findOne({
        _id: encounterId,
        owner: ownerId,
        sessionId,
      });
      if (current?.status === 'resolving') {
        throw createHttpError(409, 'Another action is already resolving for this encounter');
      }
      throw createHttpError(404, 'This wild encounter is no longer active');
    }

    return res.json({ encounterId, message: 'Got away safely!' });
  } catch (error) {
    return sendControllerError(res, error, 'Failed to run', 'Run');
  }
}

// @desc    Weaken a specific wild pokemon
// @route   POST /api/wild/weaken
async function weakenPokemon(req, res) {
  let lockedEncounter;
  let sessionId;

  try {
    const ownerId = req.user._id;
    sessionId = readSessionId(req);
    const encounterId = readEncounterId(req);
    lockedEncounter = await lockEncounter(ownerId, sessionId, encounterId);

    const wild = lockedEncounter.pokemon;
    const damage = calculateWeakenDamage(wild.maxHp);
    const hp = Math.max(1, wild.hp - damage);
    const fled = rollPercentage() < 10;
    const lockFilter = encounterLockFilter(lockedEncounter, ownerId, sessionId);

    if (fled) {
      const resolved = await WildEncounter.deleteOne(lockFilter);
      if (resolved.deletedCount !== 1) {
        throw createHttpError(409, 'This encounter was already resolved');
      }
      return res.json({
        encounterId,
        fled: true,
        damage,
        message: 'The wild Pokémon fled!',
      });
    }

    const updated = await WildEncounter.updateOne(
      lockFilter,
      {
        $set: {
          'pokemon.hp': hp,
          status: 'active',
          lockExpiresAt: null,
          expiresAt: nextEncounterExpiry(),
        },
        $inc: {
          weakenedAttempts: 1,
          version: 1,
        },
      },
    );

    if (updated.modifiedCount !== 1) {
      throw createHttpError(409, 'This encounter action is no longer current');
    }

    return res.json({
      encounterId,
      fled: false,
      damage,
      hp,
      maxHp: wild.maxHp,
      weakenedAttempts: lockedEncounter.weakenedAttempts + 1,
    });
  } catch (error) {
    try {
      await releaseEncounterLock(lockedEncounter, req.user._id, sessionId);
    } catch (unlockError) {
      console.error('Weaken unlock error:', unlockError);
    }
    return sendControllerError(res, error, 'Failed to weaken Pokémon', 'Weaken');
  }
}

module.exports = {
  getActiveEncounter,
  getEncounter,
  catchPokemon,
  runFromEncounter,
  weakenPokemon,
};
