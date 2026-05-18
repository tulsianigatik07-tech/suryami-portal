const express = require('express');
const router = express.Router();
const adminBookingController = require('./admin-booking.controller');
const { authenticate, requireAdmin } = require('../../auth/auth.middleware');

router.use(authenticate);
router.use(requireAdmin);

router.get('/', adminBookingController.listAllBookings);
router.get('/:id', adminBookingController.getBooking);
router.patch('/:id/confirm', adminBookingController.confirmBooking);
router.patch('/:id/start', adminBookingController.startBooking);
router.patch('/:id/complete', adminBookingController.completeBooking);
router.post('/:id/company-cancel', adminBookingController.companyCancelBooking);

module.exports = router;
