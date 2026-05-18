// One-time script to seed center coordinates for existing zones.
// Run with: node prisma/seed-zone-centers.js
// Safe to re-run — it only updates fields that exist.

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Sensible Dubai zone centers. Manish can refine these later via the admin UI.
const ZONE_CENTERS = {
    'DXB Airport': { lat: 25.2532, lng: 55.3657, notes: 'Dubai International Airport — all terminals' },
    'AUH Airport': { lat: 24.4330, lng: 54.6511, notes: 'Abu Dhabi International Airport (Zayed Intl)' },
  
    'Zone 1':  { lat: 25.2700, lng: 55.3100, notes: 'Deira / Bur Dubai / Port Rashid / Satwa / Jumeirah-1' },
    'Zone 2':  { lat: 25.2000, lng: 55.2700, notes: 'SZR / Downtown / Jumeirah Beach Hotels / Silicon Oasis / International City' },
    'Zone 3':  { lat: 25.0800, lng: 55.1400, notes: 'Al Barsha / Palm Jumeirah / Marina / JLT / Dubai Land' },
    'Zone 4':  { lat: 24.9900, lng: 55.1000, notes: 'Jebel Ali Hotels / Jebel Ali Port / Gardens / DIP / JVC / IMG' },
    'Zone 5':  { lat: 24.9000, lng: 55.1600, notes: 'Al Maktoum APT (DWC) / Lapita / Al Sahar / Gantooth' },
    'Zone 6':  { lat: 24.7800, lng: 55.4200, notes: 'Bab Al Shams / Al Maha (desert resorts)' },
    'Zone 7':  { lat: 24.4700, lng: 54.3700, notes: 'Abu Dhabi City' },
    'Zone 8':  { lat: 25.3500, lng: 55.4000, notes: 'Sharjah' },
    'Zone 9':  { lat: 25.4100, lng: 55.4400, notes: 'Ajman' },
    'Zone 10': { lat: 25.7800, lng: 55.9500, notes: 'Ras Al Khaimah (RAK)' },
    'Zone 11': { lat: 25.1300, lng: 56.3300, notes: 'Fujairah / Khorfakkan / Dibba (East coast)' },
  
    'Zone 12': { lat: 24.2075, lng: 55.7447, notes: 'Al Ain city' },
    'Zone 13': { lat: 24.4672, lng: 54.6031, notes: 'Yas Island, Abu Dhabi (Ferrari World, Yas Marina)' },
    'Zone 14': { lat: 24.5414, lng: 54.4364, notes: 'Saadiyat Island, Abu Dhabi (Louvre, beaches)' },
    'Zone 15': { lat: 24.5117, lng: 54.4117, notes: 'Maria Island, Abu Dhabi' },
    'Zone 16': { lat: 24.2167, lng: 54.7833, notes: 'Al Wathba Desert Resort, Abu Dhabi' },
    'Zone 17': { lat: 24.3500, lng: 52.6500, notes: 'Sir Baniyas Island (via Dana Jetty)' },
    'Zone 18': { lat: 22.8861, lng: 55.4972, notes: 'Qasr Al Sarab desert resort (Liwa)' },
    'Zone 19': { lat: 25.5519, lng: 55.5550, notes: 'Umm Al Quwain (UAQ) city hotels' },
    'Zone 20': { lat: 25.2225, lng: 55.3553, notes: 'Dubai Festival City' },
  };

async function main() {
  console.log('Starting zone center seeding...\n');

  const zones = await prisma.zone.findMany({ orderBy: { zoneNumber: 'asc' } });
  console.log(`Found ${zones.length} zones in database.\n`);

  let updated = 0;
  let skipped = 0;

  for (const zone of zones) {
    const config = ZONE_CENTERS[zone.name];

    if (!config) {
      console.log(`⚠️  Skipping "${zone.name}" (no config defined)`);
      skipped++;
      continue;
    }

    await prisma.zone.update({
      where: { id: zone.id },
      data: {
        centerLat: config.lat,
        centerLng: config.lng,
        specialNotes: zone.specialNotes || config.notes,
      },
    });

    console.log(`✅ Updated "${zone.name}"  →  [${config.lat}, ${config.lng}]`);
    updated++;
  }

  console.log(`\n✨ Done. Updated: ${updated} | Skipped: ${skipped}`);
}

main()
  .catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });