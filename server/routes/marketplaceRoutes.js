const express = require('express');
const router = express.Router();
const {
  getListings,
  getMyListings,
  listPokemon,
  removeListing,
  buyPokemon,
} = require('../controllers/marketplaceController');
const { protect } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateObjectId');

const validateListingId = validateObjectId({ label: 'listing ID' });
const validatePokemonId = validateObjectId({
  source: 'body',
  field: 'pokemonId',
  label: 'Pokémon ID',
});

router.get('/', protect, getListings);
router.get('/my-listings', protect, getMyListings);
router.post('/list', protect, validatePokemonId, listPokemon);
router.delete('/:id', protect, validateListingId, removeListing);
router.post('/:id/buy', protect, validateListingId, buyPokemon);

module.exports = router;
