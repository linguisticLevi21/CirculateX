const express = require('express');
const multer = require('multer');
const { protect } = require('../middleware/auth');
const { uploadImage } = require('../controllers/uploadController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// POST /api/upload/image
router.post('/image', protect, upload.single('image'), uploadImage);

module.exports = router;
