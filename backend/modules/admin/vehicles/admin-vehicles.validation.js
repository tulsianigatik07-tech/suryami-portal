const Joi = require('joi');

const updateVehicleSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).optional(),
  description: Joi.string().max(500).allow('').optional(),
  category: Joi.string().max(50).optional(),
  seatingCapacity: Joi.number().integer().min(1).max(50).optional(),
  imageUrl: Joi.string().uri().allow('', null).optional(),
  displayOrder: Joi.number().integer().min(0).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

module.exports = { updateVehicleSchema };
