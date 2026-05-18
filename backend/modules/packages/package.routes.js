const express = require('express');
const router = express.Router();
const packageController = require('./package.controller');

router.get('/', packageController.listPackages);

module.exports = router;
