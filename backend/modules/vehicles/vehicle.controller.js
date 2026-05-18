const vehicleService = require('./vehicle.service');

async function listVehicles(req, res) {
  try {
    const vehicles = await vehicleService.listActiveVehicles();
    return res.status(200).json(vehicles);
  } catch (err) {
    console.error('listVehicles error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
}

module.exports = { listVehicles };
