const service = require('./admin-vehicles.service');
const { updateVehicleSchema } = require('./admin-vehicles.validation');

async function patchVehicle(req, res) {
  try {
    const { error, value } = updateVehicleSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    const updated = await service.updateVehicle(req.params.id, value);
    return res.json(updated);
  } catch (err) {
    if (err.code === 'NOT_FOUND') return res.status(404).json({ error: err.message });
    if (err.code === 'DUPLICATE_NAME') return res.status(409).json({ error: err.message });
    console.error('patchVehicle error:', err);
    return res.status(500).json({ error: 'Failed to update vehicle' });
  }
}

module.exports = { patchVehicle };
