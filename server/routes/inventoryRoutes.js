const express = require('express');
const router = express.Router();
const {
  getInventory,
  usePotion,
  useRareCandy,
} = require('../controllers/inventoryController');
const { protect } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateObjectId');

const validatePokemonId = validateObjectId({
  source: 'body',
  field: 'pokemonId',
  label: 'Pokémon ID',
});

router.get('/', protect, getInventory);
router.post('/use-potion', protect, validatePokemonId, usePotion);
router.post('/use-rarecandy', protect, validatePokemonId, useRareCandy);

module.exports = router;
