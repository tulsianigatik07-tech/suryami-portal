const adminBookingService = require('./admin-booking.service');
const {
  companyCancelSchema,
  confirmBookingSchema,
  startBookingSchema,
  completeBookingSchema,
  listAdminBookingsQuerySchema,
} = require('./admin-booking.validation');

function buildLifecycleHandler(serviceFn, schema, actionLabel) {
  return async function (req, res) {
    try {
      const { error } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const booking = await serviceFn(req.params.id);

      return res.status(200).json({
        message: `Booking ${actionLabel} successfully.`,
        booking,
      });
    } catch (err) {
      console.error(`${actionLabel} error:`, err.message);

      if (err.message === 'Booking not found') {
        return res.status(404).json({ error: err.message });
      }
      if (err.message.includes('Cannot transition')) {
        return res.status(409).json({ error: err.message });
      }
      return res.status(500).json({ error: `Failed to ${actionLabel}` });
    }
  };
}

const confirmBooking = buildLifecycleHandler(
  adminBookingService.confirmBooking,
  confirmBookingSchema,
  'confirm'
);

const startBooking = buildLifecycleHandler(
  adminBookingService.startBooking,
  startBookingSchema,
  'start'
);

const completeBooking = buildLifecycleHandler(
  adminBookingService.completeBooking,
  completeBookingSchema,
  'complete'
);

async function listAllBookings(req, res) {
  try {
    const { error, value } = listAdminBookingsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    const result = await adminBookingService.listAllBookings(value);
    return res.status(200).json(result);
  } catch (err) {
    console.error('listAllBookings error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch bookings' });
  }
}

async function getBooking(req, res) {
  try {
    const booking = await adminBookingService.getBookingByIdAsAdmin(req.params.id);
    return res.status(200).json({ booking });
  } catch (err) {
    console.error('getBooking error:', err.message);
    if (err.message === 'Booking not found') {
      return res.status(404).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to fetch booking' });
  }
}

async function companyCancelBooking(req, res) {
  try {
    const { error, value } = companyCancelSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    const result = await adminBookingService.companyCancelBooking(
      req.params.id,
      req.user.userId,
      value
    );
    return res.status(200).json({
      message: 'Booking cancelled by company. Full refund credited to agent wallet.',
      booking: result.booking,
      refundRequest: result.refundRequest,
      wallet: { balance: result.wallet.balance },
      transaction: result.transaction,
    });
  } catch (err) {
    console.error('companyCancelBooking error:', err.message);
    if (err.message === 'Booking not found' || err.message === 'Agent wallet not found') {
      return res.status(404).json({ error: err.message });
    }
    if (err.message.includes('Cannot cancel')) {
      return res.status(409).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to cancel booking' });
  }
}

module.exports = {
  confirmBooking,
  startBooking,
  completeBooking,
  listAllBookings,
  getBooking,
  companyCancelBooking,
};
