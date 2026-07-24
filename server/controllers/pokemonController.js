const Pokemon = require('../models/Pokemon');
const User = require('../models/User');
const Inventory = require('../models/Inventory');
const { fetchPokemon } = require('../services/pokeApiService');
const { getEvolutionInfo } = require('../services/evolutionService');
const {
  reconcileOwnerBattleLocks,
} = require('../services/battleLockService');
const { runTransaction } = require('../utils/runTransaction');

const STARTERS = {
  bulbasaur: 1,
  charmander: 4,
  squirtle: 7,
};

// @desc    Get available starters
// @route   GET /api/pokemon/starters
const getStarters = async (req, res) => {
  try {
    const starters = await Promise.all(
      Object.entries(STARTERS).map(async ([name, id]) => {
        const data = await fetchPokemon(id);
        return {
          name,
          pokedexId: id,
          types: data.types,
          sprite: data.sprite,
          stats: data.stats,
        };
      })
    );
    res.json(starters);
  } catch (error) {
    console.error('Get starters error:', error);
    res.status(500).json({ message: 'Failed to fetch starters' });
  }
};

// @desc    Choose a starter pokemon
// @route   POST /api/pokemon/choose-starter
const chooseStarter = async (req, res) => {
  try {
    const { starter } = req.body;
    const userId = req.user._id;

    // Validate starter choice
    if (!starter || !STARTERS[starter.toLowerCase()]) {
      return res.status(400).json({
        message: 'Invalid starter. Choose bulbasaur, charmander, or squirtle',
      });
    }

    const starterName = starter.toLowerCase();
    const pokedexId = STARTERS[starterName];

    // Fetch pokemon data from PokeAPI
    const pokeData = await fetchPokemon(pokedexId);

    // Scale stats for level 5
    const levelMultiplier = 0.5;
    const scaledHp = Math.floor(pokeData.stats.hp * levelMultiplier) + 20;

    const result = await runTransaction(async (session) => {
      const user = await User.findById(userId).session(session);
      const existingStarter = await Pokemon.findOne({
        owner: userId,
        isStarter: true,
      }).session(session);

      // Reconcile retries and any historical partial write instead of trapping
      // the trainer on the starter screen after the first request committed.
      if (existingStarter) {
        if (!user.starterChosen) {
          user.starterChosen = true;
          await user.save({ session });
        }

        await Inventory.findOneAndUpdate(
          { owner: userId },
          { $setOnInsert: { owner: userId } },
          { upsert: true, new: true, setDefaultsOnInsert: true, session }
        );
        return { pokemon: existingStarter, created: false };
      }

      const [pokemon] = await Pokemon.create(
        [
          {
            owner: userId,
            pokedexId: pokeData.pokedexId,
            name: pokeData.name,
            level: 5,
            xp: 0,
            hp: scaledHp,
            maxHp: scaledHp,
            attack: Math.floor(pokeData.stats.attack * levelMultiplier) + 5,
            defense: Math.floor(pokeData.stats.defense * levelMultiplier) + 5,
            speed: Math.floor(pokeData.stats.speed * levelMultiplier) + 5,
            types: pokeData.types,
            moves: pokeData.moves,
            sprite: pokeData.sprite,
            spriteback: pokeData.spriteback,
            isStarter: true,
          },
        ],
        { session }
      );

      user.starterChosen = true;
      await user.save({ session });

      await Inventory.findOneAndUpdate(
        { owner: userId },
        { $setOnInsert: { owner: userId } },
        { upsert: true, new: true, setDefaultsOnInsert: true, session }
      );

      return { pokemon, created: true };
    });

    res.status(result.created ? 201 : 200).json(result.pokemon);
  } catch (error) {
    console.error('Choose starter error:', error);
    res.status(500).json({ message: 'Failed to choose starter' });
  }
};

// @desc    Get user's pokemon collection
// @route   GET /api/pokemon/collection
const getCollection = async (req, res) => {
  try {
    const hasBattleLocks = await Pokemon.exists({
      owner: req.user._id,
      activeBattle: { $ne: null },
    });
    if (hasBattleLocks) {
      await runTransaction((session) =>
        reconcileOwnerBattleLocks({
          ownerId: req.user._id,
          session,
        }),
      );
    }

    const pokemon = await Pokemon.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(pokemon);
  } catch (error) {
    console.error('Get collection error:', error);
    res.status(500).json({ message: 'Failed to fetch collection' });
  }
};

// @desc    Get single pokemon details
// @route   GET /api/pokemon/:id
const getPokemonById = async (req, res) => {
  try {
    const pokemon = await Pokemon.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!pokemon) {
      return res.status(404).json({ message: 'Pokémon not found' });
    }

    res.json(pokemon);
  } catch (error) {
    console.error('Get pokemon error:', error);
    res.status(500).json({ message: 'Failed to fetch Pokémon' });
  }
};

// @desc    Set or clear a nickname for one owned pokemon
// @route   PATCH /api/pokemon/:id/nickname
const updateNickname = async (req, res) => {
  try {
    if (typeof req.body.nickname !== 'string') {
      return res.status(400).json({ message: 'Nickname must be text' });
    }

    const nickname = req.body.nickname.trim();
    if (nickname.length > 20) {
      return res.status(400).json({ message: 'Nickname must be at most 20 characters' });
    }

    const pokemon = await Pokemon.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!pokemon) {
      return res.status(404).json({ message: 'Pokémon not found' });
    }
    if (pokemon.listedForSale) {
      return res.status(409).json({
        message: 'Recall this Pokémon from the marketplace before renaming it.',
      });
    }

    pokemon.nickname = nickname || null;
    await pokemon.save();

    res.json({ _id: pokemon._id, nickname: pokemon.nickname });
  } catch (error) {
    console.error('Update nickname error:', error);
    res.status(500).json({ message: 'Failed to update nickname' });
  }
};

// @desc    Get evolution chain for a pokemon
// @route   GET /api/pokemon/:id/evolution
const getEvolution = async (req, res) => {
  try {
    const pokemon = await Pokemon.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!pokemon) {
      return res.status(404).json({ message: 'Pokémon not found' });
    }

    const evoInfo = await getEvolutionInfo(pokemon.pokedexId);
    res.json(evoInfo);
  } catch (error) {
    console.error('Get evolution error:', error);
    res.status(500).json({ message: 'Failed to fetch evolution info' });
  }
};

// @desc    Persist a favorite state for one owned pokemon
// @route   PATCH /api/pokemon/:id/favorite
const updateFavorite = async (req, res) => {
  try {
    const { favorite } = req.body;

    if (typeof favorite !== 'boolean') {
      return res.status(400).json({ message: 'Favorite must be true or false' });
    }

    const pokemon = await Pokemon.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user._id,
      },
      { $set: { favorite } },
      { new: true, runValidators: true }
    );

    if (!pokemon) {
      return res.status(404).json({ message: 'Pokémon not found' });
    }

    res.json({
      _id: pokemon._id,
      favorite: pokemon.favorite,
    });
  } catch (error) {
    console.error('Update favorite error:', error);
    res.status(500).json({ message: 'Failed to update favorite' });
  }
};

module.exports = {
  getStarters,
  chooseStarter,
  getCollection,
  getPokemonById,
  updateNickname,
  getEvolution,
  updateFavorite,
};
