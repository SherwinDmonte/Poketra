const LEGENDARY_IDS = new Set([
  144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 377, 378, 379, 380,
  381, 382, 383, 384, 385, 386,
]);

const RARE_IDS = new Set([
  131, 133, 134, 135, 136, 142, 143, 147, 148, 149, 196, 197, 201, 246, 247,
  248, 280, 281, 282, 302, 303, 359, 371, 372, 373,
]);

export function getGeneration(pokedexId) {
  if (pokedexId <= 151) return 1;
  if (pokedexId <= 251) return 2;
  if (pokedexId <= 386) return 3;
  if (pokedexId <= 493) return 4;
  if (pokedexId <= 649) return 5;
  if (pokedexId <= 721) return 6;
  if (pokedexId <= 809) return 7;
  return 8;
}

// A deterministic UI tier derived from persisted species and level data. This
// is Poketra's field-readiness classification, not a PokéAPI rarity attribute.
export function getFieldTier(pokemon) {
  if (LEGENDARY_IDS.has(pokemon.pokedexId)) return 'legendary';
  if (RARE_IDS.has(pokemon.pokedexId)) return 'epic';
  if (pokemon.level >= 35) return 'rare';
  if (pokemon.level >= 18) return 'uncommon';
  return 'common';
}

export function getDisplayName(pokemon) {
  return pokemon.nickname || pokemon.name;
}
