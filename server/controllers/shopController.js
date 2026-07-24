const Inventory = require('../models/Inventory');
const User = require('../models/User');
const SHOP_ITEMS = require('../config/shopItems');
const { runTransaction, createHttpError } = require('../utils/runTransaction');

// @desc    Get all shop items
// @route   GET /api/shop
const getShopItems = async (req, res) => {
  try {
    const items = Object.values(SHOP_ITEMS);
    res.json(items);
  } catch (error) {
    console.error('Get shop error:', error);
    res.status(500).json({ message: 'Failed to fetch shop items' });
  }
};

// @desc    Purchase an item
// @route   POST /api/shop/buy
const buyItem = async (req, res) => {
  try {
    const { itemKey, quantity } = req.body;
    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      return res.status(400).json({ message: 'Quantity must be an integer from 1 to 99' });
    }

    // Validate item
    const item = SHOP_ITEMS[itemKey];
    if (!item) {
      return res.status(400).json({ message: 'Invalid item' });
    }

    const totalCost = item.cost * qty;

    const { user, inventory } = await runTransaction(async (session) => {
      const updatedUser = await User.findOneAndUpdate(
        { _id: req.user._id, coins: { $gte: totalCost } },
        { $inc: { coins: -totalCost } },
        { new: true, session }
      );

      if (!updatedUser) {
        const currentUser = await User.findById(req.user._id)
          .select('coins')
          .session(session);
        throw createHttpError(
          400,
          `Not enough coins. Need ${totalCost}, have ${currentUser?.coins ?? 0}`
        );
      }

      const updatedInventory = await Inventory.findOneAndUpdate(
        { owner: req.user._id },
        {
          $setOnInsert: { owner: req.user._id },
          $inc: { [itemKey]: qty },
        },
        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true,
          session,
        }
      );

      return { user: updatedUser, inventory: updatedInventory };
    });

    res.json({
      message: `Purchased ${qty}x ${item.name}`,
      coins: user.coins,
      inventory,
    });
  } catch (error) {
    console.error('Buy item error:', error);
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : 'Failed to purchase item' });
  }
};

module.exports = { getShopItems, buyItem };
