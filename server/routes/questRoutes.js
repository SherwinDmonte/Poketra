const express = require('express');
const router = express.Router();
const { getQuests, claimQuest } = require('../controllers/questController');
const { protect } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateObjectId');

const validateQuestId = validateObjectId({ label: 'quest ID' });

router.get('/', protect, getQuests);
router.post('/:id/claim', protect, validateQuestId, claimQuest);

module.exports = router;
