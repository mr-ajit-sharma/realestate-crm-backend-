const express = require('express');
const router = express.Router();

const {
  uploadSingle,
  uploadMultiple,
  uploadMiddleware
} = require('../controllers/uploadController');

const protect = require('../middleware/auth');

// Single Image Upload
router.post(
  '/',
  protect,
  uploadMiddleware.single('image'),
  uploadSingle
);

// Multiple Images Upload
router.post(
  '/multiple',
  protect,
  uploadMiddleware.array('images', 10), // max 10 images
  uploadMultiple
);

module.exports = router;