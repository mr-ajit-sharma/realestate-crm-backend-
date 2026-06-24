const express = require('express');
const router = express.Router();

const {
  createDeal,
  getDeals,
  updateDealStatus,
  getDealById,
  getCommissionSummary
} = require('../controllers/dealController');

const protect = require('../middleware/auth');
const roleGuard = require('../middleware/roleguard');
const validate = require('../middleware/validate');
const { createDealSchema, updateDealStatusSchema } = require('../validators/schemas');

router.post('/', protect, validate(createDealSchema), createDeal);
router.get('/', protect, getDeals);
router.get('/commission', protect, getCommissionSummary);
router.get('/:id', protect, getDealById);
router.patch('/:id/status', protect, validate(updateDealStatusSchema), updateDealStatus);

module.exports = router;