const prisma = require('../lib/prisma');

async function listActiveVehicles() {
  const vehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  return vehicles.map((v) => ({
    id: v.id,
    name: v.name,
    category: v.category,
    seatingCapacity: v.seatingCapacity,
    description: v.description,
    imageUrl: v.imageUrl,
    displayOrder: v.displayOrder,
  }));
}

module.exports = { listActiveVehicles };
