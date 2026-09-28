const express = require('express');
const { protect } = require('../middleware/auth');
const { getChatHistory, sendMessage, markRead } = require('../controllers/messageController');

const router = express.Router();

router.get('/:requestId', protect, getChatHistory);
router.post('/:requestId', protect, sendMessage);
router.put('/:requestId/read', protect, markRead);

module.exports = router;
