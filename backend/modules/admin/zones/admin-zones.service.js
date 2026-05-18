const prisma = require('../../lib/prisma');

async function listAllZones() {
  const zones = await prisma.zone.findMany({
    orderBy: [
      { isAirport: 'desc' },
      { zoneNumber: 'asc' },
    ],
    include: {
      _count: { select: { auditLogs: true } },
    },
  });
  return zones;
}

async function getZoneById(id) {
  const zone = await prisma.zone.findUnique({
    where: { id },
    include: {
      auditLogs: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      routesFrom: {
        include: { vehicle: true, toZone: true },
      },
      routesTo: {
        include: { vehicle: true, fromZone: true },
      },
    },
  });
  return zone;
}

function determineAction(diff) {
  if ('polygon' in diff) return 'UPDATED_POLYGON';
  if ('polygonColor' in diff) return 'UPDATED_POLYGON_STYLE';
  if ('isActive' in diff) return diff.isActive ? 'ACTIVATED' : 'DEACTIVATED';
  if ('specialNotes' in diff) return 'UPDATED_NOTES';
  if ('circleHidden' in diff) return diff.circleHidden ? 'CIRCLE_HIDDEN' : 'CIRCLE_SHOWN';
  if ('circleRadius' in diff || 'circleColor' in diff) return 'UPDATED_CIRCLE_STYLE';
  return 'UPDATED_GENERAL';
}

async function resolveAdminEmail(adminUser) {
  if (adminUser.email) return adminUser.email;
  const admin = await prisma.user.findUnique({
    where: { id: adminUser.userId },
    select: { email: true },
  });
  return admin?.email || '';
}

async function updateZone(id, changes, adminUser) {
  const current = await prisma.zone.findUnique({ where: { id } });
  if (!current) {
    throw new Error('Zone not found');
  }

  const diff = {};
  const before = {};
  for (const key of Object.keys(changes)) {
    if (JSON.stringify(current[key]) !== JSON.stringify(changes[key])) {
      diff[key] = changes[key];
      before[key] = current[key];
    }
  }

  if (Object.keys(diff).length === 0) {
    return current;
  }

  const action = determineAction(diff);
  const adminEmail = await resolveAdminEmail(adminUser);

  const [updated] = await prisma.$transaction([
    prisma.zone.update({
      where: { id },
      data: diff,
    }),
    prisma.zoneAuditLog.create({
      data: {
        zoneId: id,
        action,
        changes: { before, after: diff },
        adminUserId: adminUser.userId,
        adminEmail,
      },
    }),
  ]);

  return updated;
}

async function updateZonePricing(zoneId, vehicleId, priceAED, direction, adminUser) {
  const zone = await prisma.zone.findUnique({ where: { id: zoneId } });
  if (!zone) {
    throw new Error('Zone not found');
  }

  if (zone.isAirport) {
    throw new Error('Cannot price airport-to-airport');
  }

  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) {
    throw new Error('Vehicle not found');
  }

  const airport = await prisma.zone.findFirst({ where: { isAirport: true } });
  if (!airport) {
    throw new Error('Airport zone not configured');
  }

  const pairs = [];
  if (direction === 'ARRIVAL' || direction === 'BOTH') {
    pairs.push({ fromZoneId: airport.id, toZoneId: zoneId, label: 'ARRIVAL' });
  }
  if (direction === 'DEPARTURE' || direction === 'BOTH') {
    pairs.push({ fromZoneId: zoneId, toZoneId: airport.id, label: 'DEPARTURE' });
  }

  const existing = await prisma.routePrice.findMany({
    where: {
      vehicleId,
      OR: pairs.map((p) => ({
        fromZoneId: p.fromZoneId,
        toZoneId: p.toZoneId,
      })),
    },
  });

  const before = {};
  for (const rp of existing) {
    const isArrival = rp.fromZoneId === airport.id;
    before[isArrival ? 'ARRIVAL' : 'DEPARTURE'] = rp.priceAED;
  }

  const ops = existing.map((rp) =>
    prisma.routePrice.update({
      where: { id: rp.id },
      data: { priceAED, isPlaceholder: false },
    })
  );

  const adminEmail = await resolveAdminEmail(adminUser);
  ops.push(
    prisma.zoneAuditLog.create({
      data: {
        zoneId,
        action: 'UPDATED_PRICE',
        changes: {
          vehicleId,
          vehicleName: vehicle.name,
          direction,
          before,
          after: priceAED,
        },
        adminUserId: adminUser.userId,
        adminEmail,
      },
    })
  );

  const results = await prisma.$transaction(ops);
  const updatedPrices = results.filter((r) => r && 'priceAED' in r);

  return {
    updated: updatedPrices.length,
    prices: updatedPrices,
  };
}

module.exports = {
  listAllZones,
  getZoneById,
  updateZone,
  updateZonePricing,
};
