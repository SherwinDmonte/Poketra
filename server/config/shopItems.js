const SHOP_ITEMS = {
  pokeball: {
    name: 'Poké Ball',
    key: 'pokeball',
    cost: 20,
    description: 'A standard ball for catching wild Pokémon.',
    category: 'ball',
    emoji: '🔴',
  },
  greatball: {
    name: 'Great Ball',
    key: 'greatball',
    cost: 50,
    description: 'A higher-quality ball with +20 catch bonus.',
    category: 'ball',
    emoji: '🔵',
  },
  ultraball: {
    name: 'Ultra Ball',
    key: 'ultraball',
    cost: 120,
    description: 'A top-tier ball with +40 catch bonus.',
    category: 'ball',
    emoji: '🟡',
  },
  potion: {
    name: 'Potion',
    key: 'potion',
    cost: 30,
    description: 'Restores 30 HP to a Pokémon.',
    category: 'healing',
    emoji: '💊',
    healAmount: 30,
  },
  superpotion: {
    name: 'Super Potion',
    key: 'superpotion',
    cost: 75,
    description: 'Restores 60 HP to a Pokémon.',
    category: 'healing',
    emoji: '💉',
    healAmount: 60,
  },
  rarecandy: {
    name: 'Rare Candy',
    key: 'rarecandy',
    cost: 500,
    description: 'Instantly raises a Pokémon\'s level by 1.',
    category: 'special',
    emoji: '🍬',
  },
};

module.exports = SHOP_ITEMS;
