const Joi = require('joi');

const topupSchema = Joi.object({
  amount: Joi.number().positive().min(1).max(1000000).required(),
});

module.exports = { topupSchema };