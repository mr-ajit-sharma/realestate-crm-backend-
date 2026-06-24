const express = require('express');
const router = express.Router();

const {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  getFavorites,
  addFavorite,
  removeFavorite
} = require('../controllers/propertyController');

const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createPropertySchema, updatePropertySchema } = require('../validators/schemas');

router.post('/', protect, validate(createPropertySchema), createProperty);
router.get('/favorites', protect, getFavorites);
router.get('/', protect, getProperties);
router.get('/:id', protect, getPropertyById);
router.put('/:id', protect, validate(updatePropertySchema), updateProperty);
router.delete('/:id', protect, deleteProperty);
router.post('/:id/favorite', protect, addFavorite);
router.delete('/:id/favorite', protect, removeFavorite);

module.exports = router;