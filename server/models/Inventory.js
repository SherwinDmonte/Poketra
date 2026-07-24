const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    pokeball: { type: Number, default: 5 },
    greatball: { type: Number, default: 0 },
    ultraball: { type: Number, default: 0 },
    potion: { type: Number, default: 3 },
    superpotion: { type: Number, default: 0 },
    rarecandy: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Inventory', inventorySchema);
