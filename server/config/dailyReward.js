const DAILY_REWARD_CONFIG = Object.freeze({
  baseCoins: 100,
  bonusCoins: 50,
  bonusCoinChance: 0.3,
  guaranteedItems: Object.freeze([
    Object.freeze({ key: 'pokeball', label: 'Capture Orbs', quantity: 3 }),
  ]),
  chanceItems: Object.freeze([
    Object.freeze({
      key: 'rarecandy',
      label: 'Rare Candy',
      quantity: 1,
      chance: 0.2,
    }),
  ]),
});

function getDailyRewardPreview() {
  return {
    coins: {
      minimum: DAILY_REWARD_CONFIG.baseCoins,
      maximum:
        DAILY_REWARD_CONFIG.baseCoins + DAILY_REWARD_CONFIG.bonusCoins,
      bonusChance: DAILY_REWARD_CONFIG.bonusCoinChance,
    },
    guaranteedItems: DAILY_REWARD_CONFIG.guaranteedItems.map((item) => ({
      ...item,
    })),
    chanceItems: DAILY_REWARD_CONFIG.chanceItems.map((item) => ({ ...item })),
  };
}

function rollDailyReward(random = Math.random) {
  const rewards = {
    coins: DAILY_REWARD_CONFIG.baseCoins,
    items: Object.fromEntries(
      DAILY_REWARD_CONFIG.guaranteedItems.map(({ key, quantity }) => [
        key,
        quantity,
      ]),
    ),
  };

  for (const item of DAILY_REWARD_CONFIG.chanceItems) {
    if (random() < item.chance) {
      rewards.items[item.key] = item.quantity;
    }
  }

  if (random() < DAILY_REWARD_CONFIG.bonusCoinChance) {
    rewards.coins += DAILY_REWARD_CONFIG.bonusCoins;
  }

  return rewards;
}

module.exports = {
  DAILY_REWARD_CONFIG,
  getDailyRewardPreview,
  rollDailyReward,
};
