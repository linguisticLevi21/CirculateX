const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const agentController = require('../controllers/agentController');

const router = express.Router();

// Attach user if token present without blocking anonymous marketplace queries
const optionalAuth = async (req, _res, next) => {
  try {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const token = auth.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.userId);
      if (user) req.user = user;
    }
  } catch (_) {}
  next();
};

router.get('/tools', agentController.getTools);
router.post('/chat', optionalAuth, agentController.chat);
router.post('/triage-dispute', protect, agentController.triageDispute);

module.exports = router;
