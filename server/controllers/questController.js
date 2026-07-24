const Quest = require('../models/Quest');
const User = require('../models/User');
const Inventory = require('../models/Inventory');
const { generateQuests } = require('../services/questService');
const {
  createHttpError,
  runTransaction,
} = require('../utils/runTransaction');

// @desc    Get active quests (generates if needed)
// @route   GET /api/quests
const getQuests = async (req, res) => {
  try {
    const { cycleKeys } = await generateQuests(req.user._id);

    const now = new Date();
    const quests = await Quest.find({
      owner: req.user._id,
      cycleKey: { $in: cycleKeys },
      expiresAt: { $gt: now },
    }).sort({ type: 1, createdAt: 1 });

    res.json(quests);
  } catch (error) {
    console.error('Get quests error:', error);
    res.status(500).json({ message: 'Failed to fetch quests' });
  }
};

// @desc    Claim quest reward
// @route   POST /api/quests/:id/claim
const claimQuest = async (req, res) => {
  try {
    const now = new Date();
    const { quest, user } = await runTransaction(async (session) => {
      const reservedQuest = await Quest.findOneAndUpdate(
        {
          _id: req.params.id,
          owner: req.user._id,
          completed: true,
          claimed: false,
          expiresAt: { $gt: now },
        },
        { $set: { claimed: true } },
        { new: true, session },
      );

      if (!reservedQuest) {
        const existingQuest = await Quest.findOne({
          _id: req.params.id,
          owner: req.user._id,
        }).session(session);
        if (!existingQuest) throw createHttpError(404, 'Quest not found');
        if (!existingQuest.completed) {
          throw createHttpError(400, 'Quest not completed yet');
        }
        if (existingQuest.claimed) {
          throw createHttpError(400, 'Reward already claimed');
        }
        throw createHttpError(400, 'Quest has expired');
      }

      const currentUser = await User.findById(req.user._id).session(session);
      if (!currentUser) throw createHttpError(404, 'Trainer not found');

      currentUser.trainerXP += reservedQuest.rewards.xp || 0;
      currentUser.trainerLevel =
        Math.floor(currentUser.trainerXP / 100) + 1;
      currentUser.coins += reservedQuest.rewards.coins || 0;
      await currentUser.save({ session });

      if (
        reservedQuest.rewards.items &&
        reservedQuest.rewards.items.size > 0
      ) {
        let inventory = await Inventory.findOne({
          owner: currentUser._id,
        }).session(session);
        if (!inventory) inventory = new Inventory({ owner: currentUser._id });

        for (const [item, qty] of reservedQuest.rewards.items) {
          if (inventory[item] !== undefined) inventory[item] += qty;
        }
        await inventory.save({ session });
      }

      return { quest: reservedQuest, user: currentUser };
    });

    res.json({
      message: `Quest reward claimed! +${quest.rewards.xp} XP, +${quest.rewards.coins} Coins`,
      quest,
      user: {
        trainerXP: user.trainerXP,
        trainerLevel: user.trainerLevel,
        coins: user.coins,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('Claim quest error:', error);
    res.status(500).json({ message: 'Failed to claim quest reward' });
  }
};

module.exports = { getQuests, claimQuest };
