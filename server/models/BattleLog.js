const mongoose = require('mongoose');

const battleLogSchema = new mongoose.Schema(
  {
    battle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ActiveBattle',
      default: undefined,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    playerPokemon: {
      pokedexId: Number,
      name: String,
      level: Number,
      sprite: String,
    },
    enemyPokemon: {
      pokedexId: Number,
      name: String,
      level: Number,
      sprite: String,
    },
    result: {
      type: String,
      enum: ['win', 'loss', 'fled'],
      required: true,
    },
    rewards: {
      xp: { type: Number, default: 0 },
      pokemonXp: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
    },
    turns: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

battleLogSchema.index({ trainer: 1, createdAt: -1 });
battleLogSchema.index(
  { battle: 1 },
  {
    unique: true,
    sparse: true,
    name: 'one_log_per_battle_session',
  },
);

module.exports = mongoose.model('BattleLog', battleLogSchema);
