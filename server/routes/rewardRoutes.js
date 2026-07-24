const express = require('express');
const router = express.Router();
const { claimDailyReward, getDailyStatus } = require('../controllers/rewardController');
const { protect } = require('../middleware/auth');

router.get('/daily-status', protect, getDailyStatus);
router.post('/daily', protect, claimDailyReward);

module.exports = router;
