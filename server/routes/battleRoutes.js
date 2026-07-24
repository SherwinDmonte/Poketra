const express = require('express');
const router = express.Router();
const {
  startBattle,
  executeTurn,
  fleeBattle,
  getActiveBattle,
  getBattleHistory,
} = require('../controllers/battleController');
const { protect } = require('../middleware/auth');

router.get('/active', protect, getActiveBattle);
router.post('/start', protect, startBattle);
router.post('/turn', protect, executeTurn);
router.post('/flee', protect, fleeBattle);
router.get('/history', protect, getBattleHistory);

module.exports = router;
