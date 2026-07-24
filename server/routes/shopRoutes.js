const express = require('express');
const router = express.Router();
const { getShopItems, buyItem } = require('../controllers/shopController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getShopItems);
router.post('/buy', protect, buyItem);

module.exports = router;
