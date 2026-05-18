const service = require('./admin-zones.service');
const {
  updateZoneSchema,
  updatePricingSchema,
} = require('./admin-zones.validation');

async function listZones(req, res) {
  try {
    const zones = await service.listAllZones();
    return res.json(zones);
  } catch (err) {
    console.error('listZones error:', err);
    return res.status(500).json({ error: 'Failed to list zones' });
  }
}

async function getZone(req, res) {
  try {
    const zone = await service.getZoneById(req.params.id);
    if (!zone) return res.status(404).json({ error: 'Zone not found' });
    return res.json(zone);
  } catch (err) {
    console.error('getZone error:', err);
    return res.status(500).json({ error: 'Failed to fetch zone' });
  }
}

async function patchZone(req, res) {
  try {
    const { error, value } = updateZoneSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    const updated = await service.updateZone(req.params.id, value, req.user);
    return res.json(updated);
  } catch (err) {
    console.error('patchZone error:', err);
    if (err.message === 'Zone not found') {
      return res.status(404).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to update zone' });
  }
}

async function patchZonePricing(req, res) {
  try {
    const { error, value } = updatePricingSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    const result = await service.updateZonePricing(
      req.params.id,
      value.vehicleId,
      value.priceAED,
      value.direction,
      req.user
    );
    return res.json(result);
  } catch (err) {
    console.error('patchZonePricing error:', err);
    if (
      err.message === 'Zone not found' ||
      err.message === 'Vehicle not found' ||
      err.message === 'Airport zone not configured'
    ) {
      return res.status(404).json({ error: err.message });
    }
    if (err.message === 'Cannot price airport-to-airport') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: err.message || 'Failed to update pricing' });
  }
}

module.exports = { listZones, getZone, patchZone, patchZonePricing };
