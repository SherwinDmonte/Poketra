const Marketplace = require('../models/Marketplace');
const Pokemon = require('../models/Pokemon');
const User = require('../models/User');
const {
  reconcilePokemonBattleLock,
} = require('../services/battleLockService');
const {
  MIN_LISTING_PRICE,
  MAX_LISTING_PRICE,
  parseListingPrice,
  activeListingReservationFilter,
  buyerDebitFilter,
  ownedListedPokemonFilter,
  isDuplicateKeyError,
} = require('../services/marketplaceIntegrity');
const { runTransaction, createHttpError } = require('../utils/runTransaction');

// @desc    Get all active listings
// @route   GET /api/marketplace
const getListings = async (req, res) => {
  try {
    const listings = await Marketplace.find({ active: true })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(listings);
  } catch (error) {
    console.error('Get listings error:', error);
    res.status(500).json({ message: 'Failed to fetch listings' });
  }
};

// @desc    Get my listings
// @route   GET /api/marketplace/my-listings
const getMyListings = async (req, res) => {
  try {
    const listings = await Marketplace.find({
      seller: req.user._id,
      active: true,
    }).sort({ createdAt: -1 });
    res.json(listings);
  } catch (error) {
    console.error('Get my listings error:', error);
    res.status(500).json({ message: 'Failed to fetch your listings' });
  }
};

// @desc    List a pokemon for sale
// @route   POST /api/marketplace/list
const listPokemon = async (req, res) => {
  try {
    const { pokemonId, price } = req.body;
    const normalizedPrice = parseListingPrice(price);

    if (normalizedPrice === null) {
      return res.status(400).json({
        message: `Price must be a whole number between ${MIN_LISTING_PRICE} and ${MAX_LISTING_PRICE.toLocaleString()} coins`,
      });
    }

    const listing = await runTransaction(async (session) => {
      await reconcilePokemonBattleLock({
        pokemonId,
        ownerId: req.user._id,
        session,
      });

      // Reserving the Pokemon makes concurrent listing requests mutually exclusive.
      const pokemon = await Pokemon.findOneAndUpdate(
        {
          _id: pokemonId,
          owner: req.user._id,
          isStarter: false,
          listedForSale: { $ne: true },
          activeBattle: null,
        },
        { $set: { listedForSale: true } },
        { new: true, session }
      );

      if (!pokemon) {
        const currentPokemon = await Pokemon.findOne({
          _id: pokemonId,
          owner: req.user._id,
        })
          .select('isStarter listedForSale activeBattle')
          .session(session);

        if (!currentPokemon) {
          throw createHttpError(404, 'Pokémon not found in your collection');
        }

        if (currentPokemon.isStarter) {
          throw createHttpError(400, 'You cannot sell your starter Pokémon');
        }

        if (currentPokemon.activeBattle) {
          throw createHttpError(
            409,
            'Retreat from this Pokémon’s active battle before listing it.',
          );
        }

        throw createHttpError(409, 'This Pokémon is already listed');
      }

      const [createdListing] = await Marketplace.create(
        [
          {
            seller: req.user._id,
            sellerName: req.user.username,
            pokemon: pokemon._id,
            pokemonData: {
              pokedexId: pokemon.pokedexId,
              name: pokemon.name,
              level: pokemon.level,
              types: pokemon.types,
              sprite: pokemon.sprite,
              attack: pokemon.attack,
              defense: pokemon.defense,
              speed: pokemon.speed,
            },
            price: normalizedPrice,
          },
        ],
        { session }
      );

      return createdListing;
    });

    res.status(201).json(listing);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: 'This Pokémon is already listed' });
    }

    console.error('List pokemon error:', error);
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : 'Failed to list Pokémon' });
  }
};

// @desc    Remove a listing
// @route   DELETE /api/marketplace/:id
const removeListing = async (req, res) => {
  try {
    await runTransaction(async (session) => {
      // Reserving the listing prevents recall and purchase from both succeeding.
      const listing = await Marketplace.findOneAndUpdate(
        {
          _id: req.params.id,
          seller: req.user._id,
          active: true,
        },
        { $set: { active: false } },
        { new: true, session }
      );

      if (!listing) {
        throw createHttpError(404, 'Listing not found');
      }

      await Pokemon.updateOne(
        {
          _id: listing.pokemon,
          owner: req.user._id,
          listedForSale: true,
        },
        { $set: { listedForSale: false } },
        { session }
      );
    });

    res.json({ message: 'Listing removed' });
  } catch (error) {
    console.error('Remove listing error:', error);
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : 'Failed to remove listing' });
  }
};

// @desc    Buy a pokemon from marketplace
// @route   POST /api/marketplace/:id/buy
const buyPokemon = async (req, res) => {
  try {
    const settlement = await runTransaction(async (session) => {
      const ownListing = await Marketplace.findOne({
        _id: req.params.id,
        active: true,
        seller: req.user._id,
      }).session(session);

      if (ownListing) {
        throw createHttpError(400, 'You cannot buy your own Pokémon');
      }

      // Exactly one buyer can reserve an active listing.
      const listing = await Marketplace.findOneAndUpdate(
        activeListingReservationFilter(req.params.id, req.user._id),
        { $set: { active: false } },
        { new: true, session }
      );

      if (!listing) {
        throw createHttpError(404, 'Listing not found or already sold');
      }

      const pokemon = await Pokemon.findOne(
        ownedListedPokemonFilter(listing.pokemon, listing.seller)
      ).session(session);
      const seller = await User.exists({ _id: listing.seller }).session(session);

      if (!pokemon || !seller) {
        // Commit the stale listing as inactive and release any orphaned lock.
        await Pokemon.updateOne(
          {
            _id: listing.pokemon,
            owner: listing.seller,
            listedForSale: true,
          },
          { $set: { listedForSale: false } },
          { session }
        );
        return { stale: true };
      }

      // The balance predicate and debit happen in one database operation.
      const buyer = await User.findOneAndUpdate(
        buyerDebitFilter(req.user._id, listing.price),
        { $inc: { coins: -listing.price } },
        { new: true, session }
      );

      if (!buyer) {
        const currentBuyer = await User.findById(req.user._id)
          .select('coins')
          .session(session);
        throw createHttpError(
          400,
          `Not enough coins. Need ${listing.price}, have ${currentBuyer?.coins ?? 0}`
        );
      }

      // Re-check ownership and the listing lock at the transfer boundary.
      const transferredPokemon = await Pokemon.findOneAndUpdate(
        ownedListedPokemonFilter(listing.pokemon, listing.seller),
        {
          $set: {
            owner: buyer._id,
            isStarter: false,
            listedForSale: false,
            favorite: false,
          },
        },
        { new: true, session }
      );

      if (!transferredPokemon) {
        throw createHttpError(
          409,
          'Ownership changed before the trade could complete'
        );
      }

      const sellerCredit = await User.updateOne(
        { _id: listing.seller },
        { $inc: { coins: listing.price } },
        { session }
      );

      if (sellerCredit.matchedCount !== 1) {
        throw createHttpError(409, 'The seller account is no longer available');
      }

      return {
        stale: false,
        listing,
        pokemon: transferredPokemon,
        buyer,
      };
    });

    if (settlement.stale) {
      return res.status(409).json({
        message: 'This listing is no longer backed by its original owner',
      });
    }

    res.json({
      message: `Purchased ${settlement.listing.pokemonData.name} for ${settlement.listing.price} coins!`,
      pokemon: settlement.pokemon,
      coins: settlement.buyer.coins,
    });
  } catch (error) {
    console.error('Buy pokemon error:', error);
    res
      .status(error.status || 500)
      .json({ message: error.status ? error.message : 'Failed to purchase Pokémon' });
  }
};

module.exports = { getListings, getMyListings, listPokemon, removeListing, buyPokemon };
