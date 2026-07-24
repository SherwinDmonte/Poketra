const express = require('express');
const router = express.Router();
const {
  getActiveEncounter,
  getEncounter,
  catchPokemon,
  runFromEncounter,
  weakenPokemon,
} = require('../controllers/wildController');
const { protect } = require('../middleware/auth');

router.get('/active', protect, getActiveEncounter);
router.get('/encounter', protect, getEncounter);
router.post('/catch', protect, catchPokemon);
router.post('/run', protect, runFromEncounter);
router.post('/weaken', protect, weakenPokemon);

module.exports = router;
