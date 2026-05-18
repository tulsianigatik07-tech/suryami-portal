const express = require('express');
const router = express.Router();
const refundController = require('./refund.controller');
const { authenticate, requireAdmin } = require('../../auth/auth.middleware');

router.use(authenticate);
router.use(requireAdmin);

router.get('/', refundController.listRefunds);
router.get('/:id', refundController.getRefund);
router.patch('/:id/approve', refundController.approveRefund);
router.patch('/:id/reject', refundController.rejectRefund);

module.exports = router;
