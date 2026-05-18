const Joi = require('joi');

const companyCancelSchema = Joi.object({
  reason: Joi.string().min(5).max(500).required(),
  adminNote: Joi.string().max(500).optional(),
});

const confirmBookingSchema = Joi.object({
  adminNote: Joi.string().max(500).optional(),
});

const startBookingSchema = Joi.object({
  adminNote: Joi.string().max(500).optional(),
});

const completeBookingSchema = Joi.object({
  adminNote: Joi.string().max(500).optional(),
});

const listAdminBookingsQuerySchema = Joi.object({
  status: Joi.string()
    .valid('PENDING', 'CONFIRMED', 'ONGOING', 'COMPLETED', 'CANCELLED', 'REFUND_PENDING')
    .optional(),
  bookingType: Joi.string().valid('AIRPORT_TRANSFER', 'FULL_DAY').optional(),
  userId: Joi.string().optional(),
  bookingDateFrom: Joi.date().iso().optional(),
  bookingDateTo: Joi.date().iso().min(Joi.ref('bookingDateFrom')).optional()
    .messages({ 'date.min': 'bookingDateTo must be on or after bookingDateFrom' }),
  pickupDateFrom: Joi.date().iso().optional(),
  pickupDateTo: Joi.date().iso().min(Joi.ref('pickupDateFrom')).optional()
    .messages({ 'date.min': 'pickupDateTo must be on or after pickupDateFrom' }),
  hasChildSeat: Joi.boolean().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = {
  companyCancelSchema,
  confirmBookingSchema,
  startBookingSchema,
  completeBookingSchema,
  listAdminBookingsQuerySchema,
};
