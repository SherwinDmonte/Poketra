const https = require('https');

// In-memory cache to avoid hitting PokeAPI repeatedly
const cache = {};
const inFlight = new Map();

function getCachedValue(key, loader) {
  if (Object.prototype.hasOwnProperty.call(cache, key)) {
    return Promise.resolve(cache[key]);
  }
  if (inFlight.has(key)) return inFlight.get(key);

  const request = Promise.resolve()
    .then(loader)
    .then((value) => {
      cache[key] = value;
      return value;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, request);
  return request;
}

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    const request = https
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`PokeAPI request failed with status ${res.statusCode}`));
            return;
          }

          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error('Failed to parse PokeAPI response'));
          }
        });
      })
      .on('error', reject);

    request.setTimeout(10000, () => {
      request.destroy(new Error('PokeAPI request timed out'));
    });
  });
}

// Fetch a pokemon by ID or name
async function fetchPokemon(idOrName) {
  const key = `pokemon_${idOrName}`;
  return getCachedValue(key, async () => {
    const data = await fetchJSON(
      `https://pokeapi.co/api/v2/pokemon/${idOrName}`,
    );

    const pokemon = {
      pokedexId: data.id,
      name: data.name,
      types: data.types.map((t) => t.type.name),
      stats: {
        hp: data.stats.find((s) => s.stat.name === 'hp').base_stat,
        attack: data.stats.find((s) => s.stat.name === 'attack').base_stat,
        defense: data.stats.find((s) => s.stat.name === 'defense').base_stat,
        speed: data.stats.find((s) => s.stat.name === 'speed').base_stat,
      },
      sprite:
        data.sprites.other?.['official-artwork']?.front_default ||
        data.sprites.front_default,
      spriteback: data.sprites.back_default || null,
      spritePixel: data.sprites.front_default,
      moves: [],
    };

    // Fetch candidate move metadata in parallel, keeping the cold path bounded
    // by one external timeout instead of as many as twenty sequential timeouts.
    const movePool = data.moves.slice(0, 20);
    const moveDetails = await fetchDamageMoveOptions(movePool);

    if (moveDetails.length === 0) {
      moveDetails.push({
        name: 'tackle',
        power: 40,
        type: 'normal',
        pp: 35,
      });
    }

    pokemon.moves = moveDetails;
    return pokemon;
  });
}

async function fetchDamageMoveOptions(movePool, moveFetcher = fetchMoveData) {
  const results = await Promise.allSettled(
    movePool.map(async (entry) => {
      const moveData = await moveFetcher(entry.move.url);
      if (!moveData?.power || moveData.power <= 0) return null;

      return {
        name: entry.move.name.replace(/-/g, ' '),
        power: moveData.power,
        type: moveData.type,
        pp: moveData.pp || 20,
      };
    }),
  );

  return results
    .filter(({ status, value }) => status === 'fulfilled' && value)
    .map(({ value }) => value)
    .slice(0, 4);
}

// Fetch move details
async function fetchMoveData(url) {
  const key = `move_${url}`;
  return getCachedValue(key, async () => {
    const data = await fetchJSON(url);
    return {
      power: data.power,
      type: data.type.name,
      pp: data.pp,
    };
  });
}

// Fetch evolution chain for a pokemon species
async function fetchEvolutionChain(pokedexId) {
  const key = `evo_${pokedexId}`;
  return getCachedValue(key, async () => {
    const species = await fetchJSON(
      `https://pokeapi.co/api/v2/pokemon-species/${pokedexId}`,
    );
    const evoData = await fetchJSON(species.evolution_chain.url);
    return parseEvolutionNode(evoData.chain);
  });
}

// Get a random pokemon (from Gen 1-3, IDs 1-386)
function getRandomPokemonId() {
  return Math.floor(Math.random() * 386) + 1;
}

function extractIdFromUrl(url) {
  const parts = url.replace(/\/$/, '').split('/');
  return parseInt(parts[parts.length - 1], 10);
}

function parseEvolutionCondition(details = {}) {
  return {
    trigger: details.trigger?.name || null,
    minLevel: details.min_level ?? null,
    item: details.item?.name || null,
    heldItem: details.held_item?.name || null,
    knownMove: details.known_move?.name || null,
    knownMoveType: details.known_move_type?.name || null,
    location: details.location?.name || null,
    minAffection: details.min_affection ?? null,
    minBeauty: details.min_beauty ?? null,
    minHappiness: details.min_happiness ?? null,
    needsOverworldRain: Boolean(details.needs_overworld_rain),
    partySpecies: details.party_species?.name || null,
    partyType: details.party_type?.name || null,
    relativePhysicalStats: details.relative_physical_stats ?? null,
    timeOfDay: details.time_of_day || null,
    tradeSpecies: details.trade_species?.name || null,
    turnUpsideDown: Boolean(details.turn_upside_down),
    gender: details.gender ?? null,
  };
}

function parseEvolutionNode(node, parentPokedexId = null, depth = 0, parentPath = []) {
  if (!node?.species) return [];

  const pokedexId = extractIdFromUrl(node.species.url);
  const conditions = (node.evolution_details || []).map(
    parseEvolutionCondition,
  );
  const details = conditions[0] || parseEvolutionCondition();
  const path = [...parentPath, pokedexId];
  const stage = {
    name: node.species.name,
    pokedexId,
    parentPokedexId,
    depth,
    path,
    conditions,
    ...details,
  };

  return [
    stage,
    ...(node.evolves_to || []).flatMap((child) =>
      parseEvolutionNode(child, pokedexId, depth + 1, path)
    ),
  ];
}

module.exports = {
  fetchDamageMoveOptions,
  fetchPokemon,
  fetchEvolutionChain,
  getCachedValue,
  getRandomPokemonId,
  parseEvolutionNode,
};
