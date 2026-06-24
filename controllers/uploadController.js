const asyncHandler = require('express-async-handler');
const multer = require('multer');
const path = require('path');

// Multer Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  }
  cb(new Error('Only image files (jpg, jpeg, png, webp) are allowed!'));
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter
});

// @desc    Upload single image
// @route   POST /api/uploads
const uploadSingle = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }

  const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

  res.status(201).json({
    success: true,
    message: 'File uploaded successfully',
    data: {
      filename: req.file.filename,
      url: fileUrl,
      path: `/uploads/${req.file.filename}`
    }
  });
});

// @desc    Upload multiple images
// @route   POST /api/uploads/multiple
const uploadMultiple = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No files uploaded'
    });
  }

  const files = req.files.map(file => ({
    filename: file.filename,
    url: `${req.protocol}://${req.get('host')}/uploads/${file.filename}`,
    path: `/uploads/${file.filename}`
  }));

  res.status(201).json({
    success: true,
    message: `${req.files.length} files uploaded successfully`,
    data: files
  });
});

module.exports = {
  uploadSingle,
  uploadMultiple,
  uploadMiddleware: upload  // Export multer instance for routes
};