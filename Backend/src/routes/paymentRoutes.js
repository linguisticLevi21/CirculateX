const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post(
  '/checkout',
  [
    body('requestId').notEmpty().withMessage('Request ID is required'),
    body('method').optional().isIn(['UPI', 'CARD', 'NETBANKING', 'WALLET']),
  ],
  paymentController.checkout
);

router.get('/history', paymentController.getHistory);
router.get('/summary', paymentController.getSummary);
router.get('/:id', paymentController.getOne);

module.exports = router;
