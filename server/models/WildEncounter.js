const mongoose = require('mongoose');

const moveSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    power: { type: Number, default: 40 },
    type: { type: String, default: 'normal' },
    pp: { type: Number, default: 20 },
  },
  { _id: false },
);

const encounterPokemonSchema = new mongoose.Schema(
  {
    pokedexId: { type: Number, required: true },
    name: { type: String, required: true },
    level: { type: Number, required: true },
    hp: { type: Number, required: true },
    maxHp: { type: Number, required: true },
    attack: { type: Number, required: true },
    defense: { type: Number, required: true },
    speed: { type: Number, required: true },
    types: { type: [String], required: true },
    moves: { type: [moveSchema], required: true },
    sprite: { type: String, required: true },
    spriteback: { type: String, default: null },
  },
  { _id: false },
);

const wildEncounterSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      minlength: 16,
      maxlength: 128,
    },
    pokemon: {
      type: encounterPokemonSchema,
      required: true,
    },
    weakenedAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'resolving', 'completed', 'fled'],
      default: 'active',
      index: true,
    },
    version: {
      type: Number,
      default: 0,
      min: 0,
    },
    lockExpiresAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

wildEncounterSchema.index({ owner: 1, sessionId: 1 }, { unique: true });
wildEncounterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('WildEncounter', wildEncounterSchema);
