const mongoose = require('mongoose');

const battleMoveSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    power: { type: Number, required: true },
    type: { type: String, required: true },
    maxPp: { type: Number, required: true },
    currentPp: { type: Number, required: true },
  },
  { _id: false },
);

const combatantSchema = new mongoose.Schema(
  {
    dbId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    pokedexId: { type: Number, required: true },
    name: { type: String, required: true },
    level: { type: Number, required: true },
    hp: { type: Number, required: true },
    maxHp: { type: Number, required: true },
    attack: { type: Number, required: true },
    defense: { type: Number, required: true },
    speed: { type: Number, required: true },
    types: { type: [String], default: [] },
    moves: { type: [battleMoveSchema], default: [] },
    sprite: { type: String, default: null },
    spriteback: { type: String, default: null },
  },
  { _id: false },
);

const turnLogSchema = new mongoose.Schema(
  {
    turn: { type: Number, required: true },
    attacker: {
      type: String,
      enum: ['player', 'enemy'],
      required: true,
    },
    move: { type: String, required: true },
    damage: { type: Number, required: true },
    targetHp: { type: Number, required: true },
    targetMaxHp: { type: Number, required: true },
    effectiveness: { type: Number, default: 1 },
    stab: { type: Number, default: 1 },
  },
  { _id: false },
);

const activeBattleSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    player: {
      type: combatantSchema,
      required: true,
    },
    enemy: {
      type: combatantSchema,
      required: true,
    },
    turns: {
      type: Number,
      default: 0,
      min: 0,
    },
    log: {
      type: [turnLogSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['ongoing', 'completed', 'expired'],
      default: 'ongoing',
    },
    active: {
      type: Boolean,
      default: true,
    },
    revision: {
      type: Number,
      default: 0,
      min: 0,
    },
    actionLock: {
      token: { type: String, default: null },
      expiresAt: { type: Date, default: null },
    },
    settlement: {
      result: {
        type: String,
        enum: ['win', 'loss', 'fled'],
        default: null,
      },
      rewards: {
        xp: { type: Number, default: 0 },
        pokemonXp: { type: Number, default: 0 },
        coins: { type: Number, default: 0 },
      },
      evolution: {
        from: { type: String, default: null },
        to: { type: String, default: null },
      },
      finalizedAt: { type: Date, default: null },
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    purgeAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

activeBattleSchema.index(
  { owner: 1 },
  {
    unique: true,
    partialFilterExpression: { active: true },
    name: 'one_active_battle_per_trainer',
  },
);
activeBattleSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
activeBattleSchema.index({ owner: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('ActiveBattle', activeBattleSchema);
