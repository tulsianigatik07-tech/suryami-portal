const bookingService = require('./booking.service');
const { createBookingSchema, listBookingsQuerySchema, cancelBookingSchema } = require('./booking.validation');

async function createBooking(req, res) {
  try {
    const { error, value } = createBookingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await bookingService.createBooking(req.user.userId, value);

    return res.status(201).json({
      booking: result.booking,
      wallet: { balance: result.wallet.balance },
      transaction: result.transaction,
    });
  } catch (err) {
    console.error('createBooking error:', err.message);

    if (err.message.includes('Insufficient wallet balance')) {
      return res.status(402).json({ error: err.message });
    }

    if (err.name === 'PriceNotFoundError') {
      return res.status(404).json({ error: err.message });
    }

    if (err.message.includes('No price found') || err.message.includes('not currently available') || err.message.includes('not configured')) {
      return res.status(400).json({ error: err.message });
    }

    return res.status(500).json({ error: 'Failed to create booking' });
  }
}

async function listBookings(req, res) {
  try {
    const { error, value } = listBookingsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await bookingService.getBookingsByUser(req.user.userId, value);

    return res.status(200).json({
      bookings: result.bookings,
      pagination: result.pagination,
    });
  } catch (err) {
    console.error('listBookings error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch bookings' });
  }
}

async function getBooking(req, res) {
  try {
    const booking = await bookingService.getBookingById(req.params.id, req.user.userId);
    return res.status(200).json({ booking });
  } catch (err) {
    console.error('getBooking error:', err.message);

    if (err.message === 'Booking not found') {
      return res.status(404).json({ error: 'Booking not found' });
    }

    return res.status(500).json({ error: 'Failed to fetch booking' });
  }
}

async function cancelBooking(req, res) {
  try {
    const { error, value } = cancelBookingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await bookingService.cancelBooking(
      req.params.id,
      req.user.userId,
      value.reason
    );

    return res.status(200).json({
      message: 'Cancellation requested. Refund pending admin approval.',
      booking: result.booking,
      refundRequest: result.refundRequest,
      refundCalculation: result.refundCalculation,
    });
  } catch (err) {
    console.error('cancelBooking error:', err.message);

    if (err.message === 'Booking not found') {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (err.message.includes('Cannot cancel')) {
      return res.status(409).json({ error: err.message });
    }

    return res.status(500).json({ error: 'Failed to cancel booking' });
  }
}

module.exports = {
  createBooking,
  listBookings,
  getBooking,
  cancelBooking,
};

const { serviceComplaintSchema } = require('./booking.validation');

async function fileComplaint(req, res) {
  try {
    const { error, value } = serviceComplaintSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await bookingService.fileServiceComplaint(
      req.params.id,
      req.user.userId,
      value
    );

    return res.status(200).json({
      message: 'Service complaint filed. Refund pending admin approval.',
      booking: result.booking,
      refundRequest: result.refundRequest,
    });
  } catch (err) {
    console.error('fileComplaint error:', err.message);

    if (err.message === 'Booking not found') {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (err.message.includes('Complaint window expired')) {
      return res.status(409).json({ error: err.message });
    }

    if (err.message.includes('Cannot file complaint') || err.message.includes('already exists') || err.message.includes('cannot exceed')) {
      return res.status(409).json({ error: err.message });
    }

    return res.status(500).json({ error: 'Failed to file complaint' });
  }
}

module.exports.fileComplaint = fileComplaint;
