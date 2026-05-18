const express = require('express');
const router = express.Router();
const controller = require('./admin-vehicles.controller');
const { authenticate, requireAdmin } = require('../../auth/auth.middleware');

router.use(authenticate);
router.use(requireAdmin);

router.patch('/:id', controller.patchVehicle);

module.exports = router;
