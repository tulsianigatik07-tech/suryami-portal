const prisma = require('../lib/prisma');

async function listActivePackages() {
  const packages = await prisma.package.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  return packages.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    durationHours: p.durationHours,
    displayOrder: p.displayOrder,
  }));
}

module.exports = { listActivePackages };
