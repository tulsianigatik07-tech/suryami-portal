const express = require('express');
const router = express.Router();
const zoneController = require('./zone.controller');
const { authenticate } = require('../auth/auth.middleware');

router.get('/', zoneController.listZones);
router.post('/match', authenticate, zoneController.matchZone);

module.exports = router;
