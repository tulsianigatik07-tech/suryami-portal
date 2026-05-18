const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Map: current name -> { newName (Zone N), description }
const RENAMES = [
  { from: 'Abu Dhabi City',                  to: 'Zone 7',  description: 'Abu Dhabi City' },
  { from: 'Al Ain',                          to: 'Zone 12', description: 'Al Ain city' },
  { from: 'Yas Island',                      to: 'Zone 13', description: 'Yas Island, Abu Dhabi' },
  { from: 'Saadiyat Island',                 to: 'Zone 14', description: 'Saadiyat Island, Abu Dhabi' },
  { from: 'Maria Island',                    to: 'Zone 15', description: 'Maria Island, Abu Dhabi' },
  { from: 'Al Wathba Desert Resort',         to: 'Zone 16', description: 'Al Wathba Desert Resort, Abu Dhabi' },
  { from: 'Sir Baniyas Island (Dana Jetty)', to: 'Zone 17', description: 'Sir Baniyas Island via Dana Jetty' },
  { from: 'Qasr Al Sarab',                   to: 'Zone 18', description: 'Qasr Al Sarab desert resort' },
  { from: 'Umm Al Quwain City Hotels',       to: 'Zone 19', description: 'UAQ city hotels' },
  { from: 'Dubai Festival City',             to: 'Zone 20', description: 'Dubai Festival City' },
];

async function main() {
  for (const r of RENAMES) {
    const existing = await prisma.zone.findUnique({ where: { name: r.from } });
    if (!existing) {
      const already = await prisma.zone.findUnique({ where: { name: r.to } });
      if (already) {
        console.log(`Already renamed: ${r.from} -> ${r.to}`);
      } else {
        console.warn(`Skip: ${r.from} not found`);
      }
      continue;
    }
    await prisma.zone.update({
      where: { id: existing.id },
      data: { name: r.to, description: r.description },
    });
    console.log(`Renamed: ${r.from} -> ${r.to} (${r.description})`);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
