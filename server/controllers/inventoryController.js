const Inventory = require('../models/Inventory');
const Pokemon = require('../models/Pokemon');
const SHOP_ITEMS = require('../config/shopItems');
const {
  reconcilePokemonBattleLock,
} = require('../services/battleLockService');
const { checkAndEvolve } = require('../services/evolutionService');
const { runTransaction, createHttpError } = require('../utils/runTransaction');

// @desc    Get user's inventory
// @route   GET /api/inventory
const getInventory = async (req, res) => {
  try {
    const inventory = await Inventory.findOneAndUpdate(
      { owner: req.user._id },
      { $setOnInsert: { owner: req.user._id } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json(inventory);
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ message: 'Failed to fetch inventory' });
  }
};

// @desc    Use a potion on a pokemon
// @route   POST /api/inventory/use-potion
const usePotion = async (req, res) => {
  try {
    const { pokemonId, potionType } = req.body;

    if (!['potion', 'superpotion'].includes(potionType)) {
      return res.status(400).json({ message: 'Invalid potion type' });
    }

    const result = await runTransaction(async (session) => {
      const inventory = await Inventory.findOne({ owner: req.user._id }).session(session);
      if (!inventory || inventory[potionType] <= 0) {
        throw createHttpError(400, 'No potions available');
      }

      await reconcilePokemonBattleLock({
        pokemonId,
        ownerId: req.user._id,
        session,
      });

      const pokemon = await Pokemon.findOne({
        _id: pokemonId,
        owner: req.user._id,
      }).session(session);
      if (!pokemon) {
        throw createHttpError(404, 'Pokémon not found');
      }

      if (pokemon.listedForSale) {
        throw createHttpError(
          409,
          'Recall this Pokémon from the marketplace before using an item.'
        );
      }

      if (pokemon.activeBattle) {
        throw createHttpError(
          409,
          'Finish or retreat from this Pokémon’s active battle before using an item.'
        );
      }

      if (pokemon.hp >= pokemon.maxHp) {
        throw createHttpError(400, 'Pokémon is already at full HP');
      }

      const previousHp = pokemon.hp;
      const healAmount = SHOP_ITEMS[potionType].healAmount;
      pokemon.hp = Math.min(pokemon.hp + healAmount, pokemon.maxHp);
      await pokemon.save({ session });

      const updatedInventory = await Inventory.findOneAndUpdate(
        { _id: inventory._id, [potionType]: { $gte: 1 } },
        { $inc: { [potionType]: -1 } },
        { new: true, session }
      );
      if (!updatedInventory) {
        throw createHttpError(409, 'Potion stock changed. Please try again.');
      }

      return {
        pokemon,
        inventory: updatedInventory,
        healed: pokemon.hp - previousHp,
      };
    });

    res.json({
      pokemon: {
        _id: result.pokemon._id,
        hp: result.pokemon.hp,
        maxHp: result.pokemon.maxHp,
      },
      inventory: result.inventory,
      healed: result.healed,
    });
  } catch (error) {
    console.error('Use potion error:', error);
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : 'Failed to use potion' });
  }
};

// @desc    Use rare candy on a pokemon
// @route   POST /api/inventory/use-rarecandy
const useRareCandy = async (req, res) => {
  try {
    const { pokemonId } = req.body;

    const result = await runTransaction(async (session) => {
      const inventory = await Inventory.findOne({ owner: req.user._id }).session(session);
      if (!inventory || inventory.rarecandy <= 0) {
        throw createHttpError(400, 'No Rare Candy available');
      }

      await reconcilePokemonBattleLock({
        pokemonId,
        ownerId: req.user._id,
        session,
      });

      const pokemon = await Pokemon.findOne({
        _id: pokemonId,
        owner: req.user._id,
      }).session(session);
      if (!pokemon) {
        throw createHttpError(404, 'Pokémon not found');
      }

      if (pokemon.listedForSale) {
        throw createHttpError(
          409,
          'Recall this Pokémon from the marketplace before using an item.'
        );
      }

      if (pokemon.activeBattle) {
        throw createHttpError(
          409,
          'Finish or retreat from this Pokémon’s active battle before using an item.'
        );
      }

      if (pokemon.level >= 100) {
        throw createHttpError(400, 'Pokémon is already at max level');
      }

      pokemon.level += 1;
      pokemon.maxHp += 2;
      pokemon.hp = pokemon.maxHp;
      pokemon.attack += 1;
      pokemon.defense += 1;
      pokemon.speed += 1;
      await pokemon.save({ session });

      const updatedInventory = await Inventory.findOneAndUpdate(
        { _id: inventory._id, rarecandy: { $gte: 1 } },
        { $inc: { rarecandy: -1 } },
        { new: true, session }
      );
      if (!updatedInventory) {
        throw createHttpError(409, 'Rare Candy stock changed. Please try again.');
      }

      let evolution = null;
      const evoResult = await checkAndEvolve(pokemon, { session });
      if (evoResult.evolved) {
        evolution = { from: evoResult.from, to: evoResult.to };
      }

      return { pokemon, inventory: updatedInventory, evolution };
    });

    res.json(result);
  } catch (error) {
    console.error('Use rare candy error:', error);
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : 'Failed to use Rare Candy' });
  }
};

module.exports = { getInventory, usePotion, useRareCandy };
