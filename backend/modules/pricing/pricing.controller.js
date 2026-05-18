const pricingService = require('./pricing.service');
const {
  calculatePriceSchema,
  routeMatrixQuerySchema,
  packageMatrixQuerySchema,
} = require('./pricing.validation');

async function calculatePrice(req, res) {
  try {
    const { error, value } = calculatePriceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await pricingService.calculatePrice(value);
    return res.status(200).json(result);
  } catch (err) {
    if (err.name === 'PriceNotFoundError') {
      return res.status(404).json({ error: err.message });
    }
    console.error('calculatePrice error:', err.message);
    return res.status(400).json({ error: err.message });
  }
}

async function routeMatrix(req, res) {
  try {
    const { error, value } = routeMatrixQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    const result = await pricingService.getRouteMatrix(value);
    return res.status(200).json(result);
  } catch (err) {
    console.error('routeMatrix error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch route matrix' });
  }
}

async function packageMatrix(req, res) {
  try {
    const { error, value } = packageMatrixQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    const result = await pricingService.getPackageMatrix(value);
    return res.status(200).json(result);
  } catch (err) {
    console.error('packageMatrix error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch package matrix' });
  }
}

module.exports = { calculatePrice, routeMatrix, packageMatrix };
