const express = require('express');
const router = express.Router();
const bookingController = require('./booking.controller');
const { authenticate, requireAgent } = require('../auth/auth.middleware');

router.use(authenticate);
router.use(requireAgent);

router.post('/', bookingController.createBooking);
router.get('/', bookingController.listBookings);
router.get('/:id', bookingController.getBooking);
router.post('/:id/cancel', bookingController.cancelBooking);
router.post('/:id/complaint', bookingController.fileComplaint);

module.exports = router;
