const express = require('express');
const router = express.Router();
const controller = require('./admin-zones.controller');
const { authenticate, requireAdmin } = require('../../auth/auth.middleware');

router.use(authenticate);
router.use(requireAdmin);

router.get('/', controller.listZones);
router.get('/:id', controller.getZone);
router.patch('/:id', controller.patchZone);
router.patch('/:id/pricing', controller.patchZonePricing);

module.exports = router;
