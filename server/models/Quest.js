const mongoose = require('mongoose');

const questSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questId: {
      type: String,
      required: true,
    },
    cycleKey: {
      type: String,
      default: null,
    },
    type: {
      type: String,
      enum: ['daily', 'weekly'],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    target: {
      type: Number,
      required: true,
    },
    progress: {
      type: Number,
      default: 0,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    claimed: {
      type: Boolean,
      default: false,
    },
    rewards: {
      xp: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
      items: { type: Map, of: Number, default: {} },
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

questSchema.index(
  { owner: 1, cycleKey: 1, questId: 1 },
  {
    unique: true,
    partialFilterExpression: { cycleKey: { $type: 'string' } },
    name: 'unique_quest_per_cycle',
  },
);
questSchema.index({ owner: 1, type: 1, expiresAt: 1 });
questSchema.index({ expiresAt: 1 });

module.exports = mongoose.model('Quest', questSchema);
