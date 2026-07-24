const express = require('express');
const router = express.Router();
const {
  getStarters,
  chooseStarter,
  getCollection,
  getPokemonById,
  updateNickname,
  getEvolution,
  updateFavorite,
} = require('../controllers/pokemonController');
const { protect } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateObjectId');

const validatePokemonId = validateObjectId({ label: 'Pokémon ID' });

router.get('/starters', protect, getStarters);
router.post('/choose-starter', protect, chooseStarter);
router.get('/collection', protect, getCollection);
router.patch('/:id/favorite', protect, validatePokemonId, updateFavorite);
router.patch('/:id/nickname', protect, validatePokemonId, updateNickname);
router.get('/:id', protect, validatePokemonId, getPokemonById);
router.get('/:id/evolution', protect, validatePokemonId, getEvolution);

module.exports = router;
