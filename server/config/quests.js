// Daily quests reset every 24 hours
const DAILY_QUESTS = [
  {
    questId: 'daily_catch_3',
    title: 'Catch 3 Pokémon',
    description: 'Catch 3 wild Pokémon today',
    target: 3,
    tracker: 'catch',
    rewards: { xp: 50, coins: 50, items: {} },
  },
  {
    questId: 'daily_battle_3',
    title: 'Win 3 Battles',
    description: 'Win 3 battles against wild Pokémon',
    target: 3,
    tracker: 'battle_win',
    rewards: { xp: 60, coins: 60, items: {} },
  },
  {
    questId: 'daily_catch_1',
    title: 'Catch a Pokémon',
    description: 'Catch at least 1 wild Pokémon',
    target: 1,
    tracker: 'catch',
    rewards: { xp: 25, coins: 30, items: { pokeball: 3 } },
  },
];

// Weekly quests reset every 7 days
const WEEKLY_QUESTS = [
  {
    questId: 'weekly_battle_10',
    title: 'Win 10 Battles',
    description: 'Win 10 battles this week',
    target: 10,
    tracker: 'battle_win',
    rewards: { xp: 200, coins: 500, items: { rarecandy: 1 } },
  },
  {
    questId: 'weekly_catch_10',
    title: 'Catch 10 Pokémon',
    description: 'Catch 10 wild Pokémon this week',
    target: 10,
    tracker: 'catch',
    rewards: { xp: 150, coins: 300, items: { greatball: 5 } },
  },
];

module.exports = { DAILY_QUESTS, WEEKLY_QUESTS };
