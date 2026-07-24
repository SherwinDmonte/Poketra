const mongoose = require('mongoose');

const moveSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    power: { type: Number, default: 40 },
    type: { type: String, default: 'normal' },
    pp: { type: Number, default: 20 },
  },
  { _id: false }
);

const pokemonSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pokedexId: {
      type: Number,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    nickname: {
      type: String,
      default: null,
    },
    level: {
      type: Number,
      default: 5,
      min: 1,
      max: 100,
    },
    xp: {
      type: Number,
      default: 0,
    },
    hp: {
      type: Number,
      required: true,
    },
    maxHp: {
      type: Number,
      required: true,
    },
    attack: {
      type: Number,
      required: true,
    },
    defense: {
      type: Number,
      required: true,
    },
    speed: {
      type: Number,
      required: true,
    },
    types: {
      type: [String],
      required: true,
    },
    moves: {
      type: [moveSchema],
      required: true,
    },
    sprite: {
      type: String,
      required: true,
    },
    spriteback: {
      type: String,
      default: null,
    },
    isStarter: {
      type: Boolean,
      default: false,
    },
    favorite: {
      type: Boolean,
      default: false,
    },
    listedForSale: {
      type: Boolean,
      default: false,
      index: true,
    },
    activeBattle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ActiveBattle',
      default: null,
      index: true,
    },
    caughtAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast lookups
pokemonSchema.index({ owner: 1 });
pokemonSchema.index({ owner: 1, pokedexId: 1 });
pokemonSchema.index(
  { owner: 1 },
  {
    unique: true,
    partialFilterExpression: { isStarter: true },
    name: 'one_starter_per_trainer',
  }
);

module.exports = mongoose.model('Pokemon', pokemonSchema);
