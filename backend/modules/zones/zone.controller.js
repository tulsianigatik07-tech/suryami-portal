const zoneService = require('./zone.service');
const { matchZoneByCoordinates } = require('./zone-matcher.service');

async function listZones(req, res) {
  try {
    const zones = await zoneService.listActiveZones();
    return res.status(200).json(zones);
  } catch (err) {
    console.error('listZones error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch zones' });
  }
}

async function matchZone(req, res) {
  try {
    const { lat, lng, placeName } = req.body || {};

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({ error: 'lat and lng must be numbers' });
    }
    if (lat < -90 || lat > 90) {
      return res.status(400).json({ error: 'lat must be between -90 and 90' });
    }
    if (lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'lng must be between -180 and 180' });
    }
    if (placeName !== undefined && typeof placeName !== 'string') {
      return res.status(400).json({ error: 'placeName must be a string' });
    }

    const result = await matchZoneByCoordinates(lat, lng, placeName);
    return res.json(result);
  } catch (err) {
    console.error('Zone match error:', err);
    return res.status(500).json({ error: 'Failed to match zone' });
  }
}

module.exports = { listZones, matchZone };
