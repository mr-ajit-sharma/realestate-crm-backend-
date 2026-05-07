const express = require('express');
const router = express.Router();

const {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty
} = require('../controllers/propertyController');

const protect = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const validate = require('../middleware/validate');
const { createPropertySchema, updatePropertySchema } = require('../validators/schemas');

// Public routes (protected)
router.post('/', protect, validate(createPropertySchema), createProperty);
router.get('/', protect, getProperties);
router.get('/:id', protect, getPropertyById);
router.put('/:id', protect, validate(updatePropertySchema), updateProperty);
router.delete('/:id', protect, deleteProperty);

// Admin/Manager only routes (optional enhancement)
router.delete('/:id', protect, roleGuard('ADMIN', 'MANAGER'), deleteProperty);

module.exports = router;