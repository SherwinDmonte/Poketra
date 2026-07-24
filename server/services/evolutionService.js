const Pokemon = require('../models/Pokemon');
const { fetchPokemon, fetchEvolutionChain } = require('../services/pokeApiService');

/**
 * Check if a pokemon can evolve and perform evolution if ready.
 * Returns { evolved: boolean, from, to, pokemon } or { evolved: false }
 */
async function checkAndEvolve(pokemon, { session } = {}) {
  try {
    const chain = await fetchEvolutionChain(pokemon.pokedexId);

    if (!chain || chain.length < 2) {
      return { evolved: false };
    }

    const nextStages = chain.filter(
      (stage) => stage.parentPokedexId === pokemon.pokedexId
    );
    const eligibleStages = nextStages
      .map((stage) => ({
        stage,
        condition: getSupportedLevelCondition(stage),
      }))
      .filter(
        ({ condition }) =>
          condition && pokemon.level >= condition.minLevel,
      );

    // Branches and item/trade/friendship evolutions require a deliberate game
    // mechanic. Never guess a branch or convert a special evolution into a
    // made-up level threshold.
    if (eligibleStages.length !== 1) return { evolved: false };

    const nextForm = eligibleStages[0].stage;

    // Fetch new pokemon data
    const newPokeData = await fetchPokemon(nextForm.pokedexId);

    const oldName = pokemon.name;

    // Update pokemon with evolved form
    pokemon.pokedexId = newPokeData.pokedexId;
    pokemon.name = newPokeData.name;
    pokemon.types = newPokeData.types;
    pokemon.sprite = newPokeData.sprite;
    pokemon.spriteback = newPokeData.spriteback;

    // Boost stats on evolution
    pokemon.maxHp += 10;
    pokemon.hp = pokemon.maxHp;
    pokemon.attack += 5;
    pokemon.defense += 5;
    pokemon.speed += 5;

    // Update moves if new pokemon has better ones
    if (newPokeData.moves && newPokeData.moves.length > 0) {
      pokemon.moves = newPokeData.moves;
    }

    await pokemon.save({ session });

    return {
      evolved: true,
      from: oldName,
      to: newPokeData.name,
      pokemon,
    };
  } catch (error) {
    console.error('Evolution check error:', error);
    return { evolved: false };
  }
}

/**
 * Get evolution info for display (what the pokemon evolves into and at what level)
 */
async function getEvolutionInfo(pokedexId) {
  const chain = await fetchEvolutionChain(pokedexId);
  if (!chain || chain.length < 2) {
    return { hasEvolution: false, chain };
  }

  // A failed sprite lookup should not erase an otherwise valid lineage, while
  // failure to load the lineage itself is allowed to reach the controller so
  // the UI can distinguish "unavailable" from "final form".
  const enriched = await Promise.all(
    chain.map(async (stage) => {
      try {
        const data = await fetchPokemon(stage.pokedexId);
        return {
          ...stage,
          sprite: data.sprite,
          types: data.types,
        };
      } catch {
        return { ...stage, sprite: null, types: [] };
      }
    })
  );

  return { hasEvolution: true, chain: enriched };
}

function getSupportedLevelCondition(stage) {
  const conditions = stage.conditions?.length
    ? stage.conditions
    : [stage];

  return (
    conditions
      .filter(
        (condition) =>
      condition.trigger === 'level-up' &&
      Number.isFinite(condition.minLevel) &&
      !(
        condition.item ||
        condition.heldItem ||
        condition.knownMove ||
        condition.knownMoveType ||
        condition.location ||
        condition.minAffection !== null ||
        condition.minBeauty !== null ||
        condition.minHappiness !== null ||
        condition.needsOverworldRain ||
        condition.partySpecies ||
        condition.partyType ||
        condition.relativePhysicalStats !== null ||
        condition.timeOfDay ||
        condition.tradeSpecies ||
        condition.turnUpsideDown ||
        condition.gender !== null
      )
      )
      .sort((left, right) => left.minLevel - right.minLevel)[0] || null
  );
}

function isSupportedLevelEvolution(stage) {
  return Boolean(getSupportedLevelCondition(stage));
}

module.exports = {
  checkAndEvolve,
  getEvolutionInfo,
  getSupportedLevelCondition,
  isSupportedLevelEvolution,
};
