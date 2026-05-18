const Joi = require('joi');

const calculatePriceSchema = Joi.object({
  bookingType: Joi.string().valid('AIRPORT_TRANSFER', 'FULL_DAY').required(),
  vehicleId: Joi.string().required(),
  currency: Joi.string().valid('AED', 'USD').default('AED'),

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
});

const routeMatrixQuerySchema = Joi.object({
  fromZoneId: Joi.string().required(),
  toZoneId: Joi.string().required(),
});

const packageMatrixQuerySchema = Joi.object({
  packageId: Joi.string().required(),
});

module.exports = {
  calculatePriceSchema,
  routeMatrixQuerySchema,
  packageMatrixQuerySchema,
};
