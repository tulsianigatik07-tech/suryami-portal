const prisma = require('../../lib/prisma');

const ALLOWED_FIELDS = ['name', 'description', 'category', 'seatingCapacity', 'imageUrl', 'displayOrder', 'isActive'];

async function updateVehicle(id, data) {
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) {
    const err = new Error('Vehicle not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  const patch = {};
  for (const key of ALLOWED_FIELDS) {
    if (key in data) patch[key] = data[key];
  }

  if (patch.name && patch.name !== existing.name) {
    const dupe = await prisma.vehicle.findUnique({ where: { name: patch.name } });
    if (dupe && dupe.id !== id) {
      const err = new Error('A vehicle with this name already exists');
      err.code = 'DUPLICATE_NAME';
      throw err;
    }
  }

  const updated = await prisma.vehicle.update({
    where: { id },
    data: patch,
  });
  return updated;
}

module.exports = { updateVehicle };
