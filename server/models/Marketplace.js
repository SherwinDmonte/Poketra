const mongoose = require('mongoose');

const marketplaceSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sellerName: {
      type: String,
      required: true,
    },
    pokemon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pokemon',
      required: true,
    },
    pokemonData: {
      pokedexId: Number,
      name: String,
      level: Number,
      types: [String],
      sprite: String,
      attack: Number,
      defense: Number,
      speed: Number,
    },
    price: {
      type: Number,
      required: true,
      min: [10, 'Minimum price is 10 coins'],
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

marketplaceSchema.index({ active: 1, createdAt: -1 });
marketplaceSchema.index({ seller: 1 });
marketplaceSchema.index(
  { pokemon: 1 },
  {
    unique: true,
    partialFilterExpression: { active: true },
    name: 'one_active_listing_per_pokemon',
  }
);

module.exports = mongoose.model('Marketplace', marketplaceSchema);
