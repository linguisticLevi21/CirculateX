const express = require('express');
const { protect } = require('../middleware/auth');
const { fileDispute, getMyDisputes, getDispute, resolveDispute } = require('../controllers/disputeController');

const router = express.Router();

router.post('/', protect, fileDispute);
router.get('/mine', protect, getMyDisputes);
router.get('/:id', protect, getDispute);
router.put('/:id/resolve', protect, resolveDispute); // in production: add isAdmin middleware

module.exports = router;
