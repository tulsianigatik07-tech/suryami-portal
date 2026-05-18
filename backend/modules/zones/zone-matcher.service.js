const { booleanPointInPolygon, point, polygon: turfPolygon } = require('@turf/turf');
const prisma = require('../lib/prisma');

async function matchZoneByCoordinates(lat, lng, placeName = '') {
  const airportKeywords = ['airport', 'dxb', 'dwc', 'terminal'];
  const lowerName = (placeName || '').toLowerCase();
  if (airportKeywords.some((k) => lowerName.includes(k))) {
    const airportZone = await prisma.zone.findFirst({
      where: { isAirport: true, isActive: true },
    });
    if (airportZone) {
      return {
        zoneId: airportZone.id,
        zoneName: airportZone.name,
        description: airportZone.description,
        confidence: 1.0,
        method: 'keyword',
        outOfArea: false,
      };
    }
  }

  const zones = await prisma.zone.findMany({
    where: { isActive: true, polygon: { not: null } },
  });

  const userPoint = point([lng, lat]);

  console.log(`[matcher] Total zones with polygons: ${zones.length}`);
  console.log(`[matcher] Checking point [lng=${lng}, lat=${lat}]`);
  for (const zone of zones) {
    try {
      // Handle both nested and flat polygon storage
      const coords = Array.isArray(zone.polygon[0][0])
        ? zone.polygon
        : [zone.polygon];
      const zonePoly = turfPolygon(coords);
      const isInside = booleanPointInPolygon(userPoint, zonePoly);
      console.log(`[matcher] Zone ${zone.name}: depth=${Array.isArray(zone.polygon[0][0]) ? 'nested' : 'flat'}, inside=${isInside}`);
      if (isInside) {
        return {
          zoneId: zone.id,
          zoneName: zone.name,
          description: zone.description,
          confidence: 1.0,
          method: 'polygon',
          outOfArea: false,
        };
      }
    } catch (err) {
      console.error(`Zone polygon check failed for ${zone.name}:`, err.message);
      continue;
    }
  }

  return {
    zoneId: null,
    zoneName: null,
    confidence: 0,
    method: 'none',
    outOfArea: true,
    message: 'Location is outside our defined service zones. Admin review required.',
  };
}

module.exports = { matchZoneByCoordinates };
