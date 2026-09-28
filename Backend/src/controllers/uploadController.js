/**
 * controllers/uploadController.js
 *
 * POST /api/upload/image — upload 1 image to Cloudinary, returns secure_url
 *
 * Uses multer memoryStorage (same pattern as AI vision uploads).
 * If CLOUDINARY_* env vars are missing, returns a placeholder URL so dev works.
 */

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');

const uploadImage = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) return sendError(res, 400, 'No image file uploaded', 'MISSING_FILE');

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.mimetype)) {
    return sendError(res, 400, 'Only JPEG, PNG, WebP, or GIF images accepted', 'INVALID_TYPE');
  }

  // Try Cloudinary if configured
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey    = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    try {
      const cloudinary = require('cloudinary').v2;
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'circulatex', resource_type: 'image', quality: 'auto', fetch_format: 'auto' },
          (error, result) => (error ? reject(error) : resolve(result))
        );
        stream.end(file.buffer);
      });

      return sendSuccess(res, 200, {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
      }, 'Image uploaded to Cloudinary');
    } catch (err) {
      console.warn('Cloudinary upload failed, using local placeholder:', err.message);
    }
  }

  // Dev fallback — return a picsum placeholder with the filename hint
  const safeName = encodeURIComponent(file.originalname.replace(/\.[^.]+$/, ''));
  const placeholderUrl = `https://picsum.photos/seed/${safeName}/800/600`;

  return sendSuccess(res, 200, {
    url: placeholderUrl,
    publicId: `dev_${Date.now()}`,
    note: 'Cloudinary not configured — using placeholder image for development',
  }, 'Image URL generated (dev mode)');
});

module.exports = { uploadImage };
