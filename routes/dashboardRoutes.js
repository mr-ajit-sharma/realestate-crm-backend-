const express = require('express');
const router = express.Router();

const {
  getDashboardMetrics,
  getMonthlyPerformance,
  getAgentPerformance
} = require('../controllers/dashboardController');

const protect = require('../middleware/auth');
const roleGuard = require('../middleware/roleguard');

router.get('/metrics', protect, getDashboardMetrics);
router.get('/monthly', protect, getMonthlyPerformance);
router.get('/agents', protect, roleGuard('ADMIN', 'MANAGER'), getAgentPerformance);

module.exports = router;