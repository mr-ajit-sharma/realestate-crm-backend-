const express = require('express');
const router = express.Router();

const {
  createLead,
  getLeads,
  getPipeline,
  updateLeadStage,
  getLeadById
} = require('../controllers/leadController');

const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createLeadSchema, updateLeadStageSchema } = require('../validators/schemas');

router.post('/', protect, validate(createLeadSchema), createLead);
router.get('/', protect, getLeads);
router.get('/pipeline', protect, getPipeline);           // Important: Pipeline view
router.get('/:id', protect, getLeadById);
router.patch('/:id/stage', protect, validate(updateLeadStageSchema), updateLeadStage);

module.exports = router;