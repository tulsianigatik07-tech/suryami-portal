const Joi = require('joi');

// Permissive international phone: optional +, 7-15 digits, allow spaces/dashes
const phonePattern = /^\+?[\d\s\-()]{7,20}$/;

const createBookingSchema = Joi.object({
  bookingType: Joi.string().valid('AIRPORT_TRANSFER', 'FULL_DAY').required(),

  vehicleId: Joi.string().required(),

  fromZoneId: Joi.string().when('bookingType', {
    is: 'AIRPORT_TRANSFER',
    then: Joi.required(),
    otherwise: Joi.forbidden(),
  }),
  toZoneId: Joi.string().when('bookingType', {
    is: 'AIRPORT_TRANSFER',
    then: Joi.required(),
    otherwise: Joi.forbidden(),
  }),

  packageId: Joi.string().when('bookingType', {
    is: 'FULL_DAY',
    then: Joi.required(),
    otherwise: Joi.forbidden(),
  }),

  pickupLocation: Joi.string().min(3).max(500).required(),
  dropLocation: Joi.string().min(3).max(500).required(),

  pickupDate: Joi.date().iso().greater('now').required().messages({
    'date.greater': 'pickupDate must be in the future',
  }),

  passengerName: Joi.string().min(2).max(100).required(),
  passengerPhone: Joi.string().pattern(phonePattern).required().messages({
    'string.pattern.base': 'passengerPhone must be a valid phone number',
  }),
  passengerCount: Joi.number().integer().min(1).max(20).default(1),
  flightNumber: Joi.string().max(20).optional().allow(''),
  notes: Joi.string().max(500).optional().allow(''),

  addOns: Joi.array().items(Joi.string().valid('CHILD_SEAT')).optional().default([]),

  currency: Joi.string().valid('AED', 'USD').default('AED'),
});

const listBookingsQuerySchema = Joi.object({
  status: Joi.string()
    .valid('PENDING', 'CONFIRMED', 'ONGOING', 'COMPLETED', 'CANCELLED', 'REFUND_PENDING')
    .optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const cancelBookingSchema = Joi.object({
  reason: Joi.string().min(5).max(500).required().messages({
    'string.min': 'reason must be at least 5 characters',
    'any.required': 'reason is required for cancellation',
  }),
});

const serviceComplaintSchema = Joi.object({
  reason: Joi.string().min(10).max(1000).required().messages({
    'string.min': 'reason must be at least 10 characters describing the issue',
    'any.required': 'reason is required',
  }),
  suggestedAmount: Joi.number().positive().precision(2).required().messages({
    'any.required': 'suggestedAmount is required (how much you think should be refunded)',
    'number.positive': 'suggestedAmount must be greater than 0',
  }),
});

module.exports = {
  createBookingSchema,
  listBookingsQuerySchema,
  cancelBookingSchema,
  serviceComplaintSchema,
};
