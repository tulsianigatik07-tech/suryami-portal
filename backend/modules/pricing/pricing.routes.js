const express = require('express');
const router = express.Router();
const pricingController = require('./pricing.controller');
const { authenticate, requireAgent } = require('../auth/auth.middleware');

// Authenticated users (agent + admin) can read pricing matrices.
router.use(authenticate);

router.get('/route-matrix', pricingController.routeMatrix);
router.get('/package-matrix', pricingController.packageMatrix);

// Calculate-price still agent-only (used at booking time).
router.post('/calculate-price', requireAgent, pricingController.calculatePrice);

module.exports = router;
