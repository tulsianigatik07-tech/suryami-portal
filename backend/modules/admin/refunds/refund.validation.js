const Joi = require('joi');

const listRefundsQuerySchema = Joi.object({
  status: Joi.string().valid('PENDING', 'APPROVED', 'REJECTED').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const approveRefundSchema = Joi.object({
  approvedAmount: Joi.number().positive().precision(2).optional(),
  adminNote: Joi.string().max(500).optional(),
});

const rejectRefundSchema = Joi.object({
  adminNote: Joi.string().min(5).max(500).required().messages({
    'any.required': 'adminNote is required when rejecting (explain why)',
    'string.min': 'adminNote must be at least 5 characters',
  }),
});

module.exports = {
  listRefundsQuerySchema,
  approveRefundSchema,
  rejectRefundSchema,
};
