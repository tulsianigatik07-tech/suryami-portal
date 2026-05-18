const express = require('express');
const router = express.Router();
const vehicleController = require('./vehicle.controller');

router.get('/', vehicleController.listVehicles);

module.exports = router;
