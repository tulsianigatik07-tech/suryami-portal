const express = require('express');
const router = express.Router();
const walletController = require('./wallet.controller');
const { authenticate, requireAgent } = require('../auth/auth.middleware');

// All wallet routes require authentication AND agent role
router.use(authenticate);
router.use(requireAgent);

router.get('/', walletController.getWallet);
router.post('/topup/mock', walletController.topupMock);

module.exports = router;