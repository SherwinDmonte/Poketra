const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseEvolutionNode,
} = require('../services/pokeApiService');
const {
  getSupportedLevelCondition,
  isSupportedLevelEvolution,
} = require('../services/evolutionService');

const species = (name, id) => ({
  name,
  url: `https://pokeapi.co/api/v2/pokemon-species/${id}/`,
});

test('parseEvolutionNode preserves every branch and its parent path', () => {
  const tree = {
    species: species('eevee', 133),
    evolution_details: [],
    evolves_to: [
      {
        species: species('vaporeon', 134),
        evolution_details: [{
          trigger: { name: 'use-item' },
          item: { name: 'water-stone' },
          min_level: null,
        }],
        evolves_to: [],
      },
      {
        species: species('jolteon', 135),
        evolution_details: [{
          trigger: { name: 'use-item' },
          item: { name: 'thunder-stone' },
          min_level: null,
        }],
        evolves_to: [],
      },
    ],
  };

  const chain = parseEvolutionNode(tree);

  assert.deepEqual(chain.map((stage) => stage.pokedexId), [133, 134, 135]);
  assert.equal(chain[1].parentPokedexId, 133);
  assert.equal(chain[2].parentPokedexId, 133);
  assert.deepEqual(chain[2].path, [133, 135]);
  assert.equal(chain[1].item, 'water-stone');
});

test('parseEvolutionNode preserves alternative evolution conditions', () => {
  const tree = {
    species: species('sample-base', 900),
    evolution_details: [],
    evolves_to: [
      {
        species: species('sample-evolution', 901),
        evolution_details: [
          {
            trigger: { name: 'level-up' },
            min_level: 30,
            time_of_day: 'day',
          },
          {
            trigger: { name: 'use-item' },
            item: { name: 'sun-stone' },
          },
        ],
        evolves_to: [],
      },
    ],
  };

  const stage = parseEvolutionNode(tree)[1];
  assert.equal(stage.conditions.length, 2);
  assert.equal(stage.conditions[0].timeOfDay, 'day');
  assert.equal(stage.conditions[1].item, 'sun-stone');
});

test('automatic evolution accepts only unqualified level-up stages', () => {
  const levelStage = {
    trigger: 'level-up',
    minLevel: 16,
    item: null,
    heldItem: null,
    knownMove: null,
    knownMoveType: null,
    location: null,
    minAffection: null,
    minBeauty: null,
    minHappiness: null,
    needsOverworldRain: false,
    partySpecies: null,
    partyType: null,
    relativePhysicalStats: null,
    timeOfDay: null,
    tradeSpecies: null,
    turnUpsideDown: false,
    gender: null,
  };

  assert.equal(isSupportedLevelEvolution(levelStage), true);
  assert.equal(
    isSupportedLevelEvolution({ ...levelStage, trigger: 'use-item', item: 'fire-stone' }),
    false,
  );
  assert.equal(
    isSupportedLevelEvolution({ ...levelStage, timeOfDay: 'night' }),
    false,
  );
  assert.equal(
    isSupportedLevelEvolution({ ...levelStage, minLevel: null }),
    false,
  );

  const alternativeStage = {
    ...levelStage,
    minLevel: null,
    conditions: [
      { ...levelStage, trigger: 'use-item', minLevel: null, item: 'moon-stone' },
      { ...levelStage, minLevel: 36 },
    ],
  };
  assert.equal(isSupportedLevelEvolution(alternativeStage), true);
  assert.equal(getSupportedLevelCondition(alternativeStage).minLevel, 36);
});
