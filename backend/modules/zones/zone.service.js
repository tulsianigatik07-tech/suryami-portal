const prisma = require('../lib/prisma');

async function listActiveZones() {
  const zones = await prisma.zone.findMany({
    where: { isActive: true },
    orderBy: [
      { isAirport: 'desc' },
      { zoneNumber: 'asc' },
    ],
  });

  return zones.map((z) => ({
    id: z.id,
    name: z.name,
    description: z.description,
    zoneNumber: z.zoneNumber,
    isAirport: z.isAirport,
  }));
}

module.exports = { listActiveZones };
