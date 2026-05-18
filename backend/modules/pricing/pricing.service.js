const prisma = require('../lib/prisma');
const { aedToUsd, DEFAULT_EXCHANGE_RATE } = require('../../src/config/currency');

class PriceNotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PriceNotFoundError';
    this.code = 'PRICE_NOT_FOUND';
  }
}

async function calculatePrice({ bookingType, fromZoneId, toZoneId, vehicleId, packageId, currency = 'AED' }) {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle || !vehicle.isActive) {
    throw new PriceNotFoundError('Vehicle not found or inactive');
  }

  if (bookingType === 'AIRPORT_TRANSFER') {
    if (!fromZoneId || !toZoneId) {
      throw new Error('fromZoneId and toZoneId required for airport transfer');
    }

    const route = await prisma.routePrice.findUnique({
      where: {
        fromZoneId_toZoneId_vehicleId: { fromZoneId, toZoneId, vehicleId },
      },
      include: {
        fromZone: true,
        toZone: true,
        vehicle: true,
      },
    });

    if (!route || !route.isActive) {
      throw new PriceNotFoundError('Price not configured for this route/vehicle combination');
    }

    const priceAED = route.priceAED;
    const priceUSD = aedToUsd(priceAED);
    const displayPrice = currency === 'USD' ? priceUSD : priceAED;

    return {
      priceAED,
      priceUSD,
      currency,
      displayPrice,
      exchangeRate: DEFAULT_EXCHANGE_RATE,
      vehicle: {
        id: route.vehicle.id,
        name: route.vehicle.name,
        category: route.vehicle.category,
        seatingCapacity: route.vehicle.seatingCapacity,
      },
      route: {
        fromZone: {
          id: route.fromZone.id,
          name: route.fromZone.name,
          description: route.fromZone.description,
          isAirport: route.fromZone.isAirport,
        },
        toZone: {
          id: route.toZone.id,
          name: route.toZone.name,
          description: route.toZone.description,
          isAirport: route.toZone.isAirport,
        },
        isPlaceholder: route.isPlaceholder,
      },
    };
  }

  if (bookingType === 'FULL_DAY') {
    if (!packageId) {
      throw new Error('packageId required for full day');
    }

    const pkgPrice = await prisma.packagePrice.findUnique({
      where: {
        packageId_vehicleId: { packageId, vehicleId },
      },
      include: {
        package: true,
        vehicle: true,
      },
    });

    if (!pkgPrice || !pkgPrice.isActive) {
      throw new PriceNotFoundError('Price not configured for this package/vehicle combination');
    }

    const priceAED = pkgPrice.priceAED;
    const priceUSD = aedToUsd(priceAED);
    const displayPrice = currency === 'USD' ? priceUSD : priceAED;

    return {
      priceAED,
      priceUSD,
      currency,
      displayPrice,
      exchangeRate: DEFAULT_EXCHANGE_RATE,
      vehicle: {
        id: pkgPrice.vehicle.id,
        name: pkgPrice.vehicle.name,
        category: pkgPrice.vehicle.category,
        seatingCapacity: pkgPrice.vehicle.seatingCapacity,
      },
      package: {
        id: pkgPrice.package.id,
        name: pkgPrice.package.name,
        durationHours: pkgPrice.package.durationHours,
      },
    };
  }

  throw new Error(`Unknown booking type: ${bookingType}`);
}

async function getRouteMatrix({ fromZoneId, toZoneId }) {
  const routes = await prisma.routePrice.findMany({
    where: { fromZoneId, toZoneId, isActive: true },
    include: { vehicle: true },
  });

  const activeVehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  const routeByVehicleId = new Map(routes.map((r) => [r.vehicleId, r]));

  return activeVehicles
    .map((vehicle) => {
      const route = routeByVehicleId.get(vehicle.id);
      if (!route) return null;
      return {
        vehicle: {
          id: vehicle.id,
          name: vehicle.name,
          category: vehicle.category,
          seatingCapacity: vehicle.seatingCapacity,
          description: vehicle.description,
          displayOrder: vehicle.displayOrder,
        },
        priceAED: route.priceAED,
        priceUSD: aedToUsd(route.priceAED),
        isPlaceholder: route.isPlaceholder,
      };
    })
    .filter(Boolean);
}

async function getPackageMatrix({ packageId }) {
  const prices = await prisma.packagePrice.findMany({
    where: { packageId, isActive: true },
    include: { vehicle: true },
  });

  const activeVehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  const priceByVehicleId = new Map(prices.map((p) => [p.vehicleId, p]));

  return activeVehicles
    .map((vehicle) => {
      const p = priceByVehicleId.get(vehicle.id);
      if (!p) return null;
      return {
        vehicle: {
          id: vehicle.id,
          name: vehicle.name,
          category: vehicle.category,
          seatingCapacity: vehicle.seatingCapacity,
          description: vehicle.description,
          displayOrder: vehicle.displayOrder,
        },
        priceAED: p.priceAED,
        priceUSD: aedToUsd(p.priceAED),
      };
    })
    .filter(Boolean);
}

module.exports = {
  calculatePrice,
  getRouteMatrix,
  getPackageMatrix,
  PriceNotFoundError,
};
