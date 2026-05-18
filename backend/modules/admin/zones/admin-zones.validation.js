const Joi = require('joi');

const updateZoneSchema = Joi.object({
  name: Joi.string().min(1).max(100).optional(),
  description: Joi.string().max(500).allow('').optional(),
  centerLat: Joi.number().min(-90).max(90).optional(),
  centerLng: Joi.number().min(-180).max(180).optional(),
  polygon: Joi.array()
    .items(Joi.array().items(Joi.array().items(Joi.number()).length(2)).min(4))
    .optional()
    .allow(null),
  specialNotes: Joi.string().max(1000).allow('').optional(),
  internalCode: Joi.string().max(50).allow('').optional(),
  isActive: Joi.boolean().optional(),
  circleRadius: Joi.number().integer().min(8).max(36).optional(),
  circleColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).allow(null, '').optional(),
  circleHidden: Joi.boolean().optional(),
  polygonColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).allow(null, '').optional(),
}).min(1);

const updatePricingSchema = Joi.object({
  vehicleId: Joi.string().required(),
  priceAED: Joi.number().min(0).max(100000).required(),
  direction: Joi.string().valid('ARRIVAL', 'DEPARTURE', 'BOTH').default('BOTH'),
});

module.exports = { updateZoneSchema, updatePricingSchema };
