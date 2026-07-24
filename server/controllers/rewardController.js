const User = require('../models/User');
const Inventory = require('../models/Inventory');
const {
  getDailyRewardPreview,
  rollDailyReward,
} = require('../config/dailyReward');
const {
  createHttpError,
  runTransaction,
} = require('../utils/runTransaction');

const DAILY_REWARD_INTERVAL = 24 * 60 * 60 * 1000;

// @desc    Claim daily reward
// @route   POST /api/rewards/daily
const claimDailyReward = async (req, res) => {
  try {
    const rewards = rollDailyReward();
    const claimedAt = new Date();
    const cutoff = new Date(claimedAt.getTime() - DAILY_REWARD_INTERVAL);
    const { user, inventory } = await runTransaction(async (session) => {
      const eligibleUser = await User.findOneAndUpdate(
        {
          _id: req.user._id,
          $or: [
            { lastDailyReward: null },
            { lastDailyReward: { $exists: false } },
            { lastDailyReward: { $lte: cutoff } },
          ],
        },
        {
          $inc: { coins: rewards.coins },
          $set: { lastDailyReward: claimedAt },
        },
        { new: true, session },
      );

      if (!eligibleUser) {
        const currentUser = await User.findById(req.user._id).session(session);
        const nextClaimAt = currentUser?.lastDailyReward
          ? new Date(
              new Date(currentUser.lastDailyReward).getTime() +
                DAILY_REWARD_INTERVAL,
            )
          : null;
        const hoursLeft = nextClaimAt
          ? Math.max(
              1,
              Math.ceil((nextClaimAt.getTime() - Date.now()) / 3600000),
            )
          : 1;
        const error = createHttpError(
          400,
          `Daily reward already claimed. Come back in ${hoursLeft} hour${hoursLeft > 1 ? 's' : ''}.`,
        );
        error.nextClaimAt = nextClaimAt;
        throw error;
      }

      let currentInventory = await Inventory.findOne({
        owner: eligibleUser._id,
      }).session(session);
      if (!currentInventory) {
        currentInventory = new Inventory({ owner: eligibleUser._id });
      }

      for (const [item, qty] of Object.entries(rewards.items)) {
        if (currentInventory[item] !== undefined) {
          currentInventory[item] += qty;
        }
      }
      await currentInventory.save({ session });

      return { user: eligibleUser, inventory: currentInventory };
    });

    res.json({
      message: 'Daily reward claimed!',
      rewards,
      coins: user.coins,
      inventory,
      nextClaimAt: new Date(claimedAt.getTime() + DAILY_REWARD_INTERVAL),
      rewardPreview: getDailyRewardPreview(),
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        message: error.message,
        nextClaimAt: error.nextClaimAt || null,
      });
    }
    console.error('Daily reward error:', error);
    res.status(500).json({ message: 'Failed to claim daily reward' });
  }
};

// @desc    Check daily reward status
// @route   GET /api/rewards/daily-status
const getDailyStatus = async (req, res) => {
  try {
    const user = req.user;
    let canClaim = true;
    let nextClaimAt = null;

    if (user.lastDailyReward) {
      const lastClaim = new Date(user.lastDailyReward);
      const now = new Date();
      const elapsed = now - lastClaim;

      if (elapsed < DAILY_REWARD_INTERVAL) {
        canClaim = false;
        nextClaimAt = new Date(lastClaim.getTime() + DAILY_REWARD_INTERVAL);
      }
    }

    res.json({
      canClaim,
      nextClaimAt,
      rewardPreview: getDailyRewardPreview(),
    });
  } catch (error) {
    console.error('Daily status error:', error);
    res.status(500).json({ message: 'Failed to check daily status' });
  }
};

module.exports = { claimDailyReward, getDailyStatus };
