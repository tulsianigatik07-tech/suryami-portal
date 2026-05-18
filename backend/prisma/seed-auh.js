const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Vehicle bucket mapping (per user spec)
const BASIC_4_7 = ['Lexus', 'BMW 7 Series (2022-23)', 'Mercedes S-Class (2022-23)'];
const STANDARD_4_7 = ['Highlander', 'Mercedes V-Class', 'Cadillac 2020', 'Cadillac 2023-24', 'GMC Yukon', 'Tesla Model 3'];
const STANDARD_9_14 = ['Hiace'];

// AUH price rows: { zoneName, basic4_7, standard4_7, standard9_14 }
// Existing zones reuse current names (e.g. "Zone 1"). New zones get full name.
const AUH_PRICES = [
  // Renamed Zone 7
  { zoneName: 'Abu Dhabi City', basic4_7: 120, standard4_7: 150, standard9_14: 200 },
  // New zones
  { zoneName: 'Yas Island',                       basic4_7: 120, standard4_7: 150, standard9_14: 200 },
  { zoneName: 'Saadiyat Island',                  basic4_7: 120, standard4_7: 150, standard9_14: 200 },
  { zoneName: 'Maria Island',                     basic4_7: 120, standard4_7: 150, standard9_14: 200 },
  { zoneName: 'Al Wathba Desert Resort',          basic4_7: 140, standard4_7: 150, standard9_14: 350 },
  { zoneName: 'Sir Baniyas Island (Dana Jetty)',  basic4_7: 500, standard4_7: 625, standard9_14: 800 },
  { zoneName: 'Qasr Al Sarab',                    basic4_7: 500, standard4_7: 625, standard9_14: 800 },
  { zoneName: 'Umm Al Quwain City Hotels',        basic4_7: 525, standard4_7: 600, standard9_14: 825 },
  { zoneName: 'Dubai Festival City',              basic4_7: 300, standard4_7: 320, standard9_14: 450 },
  { zoneName: 'Al Ain',                           basic4_7: 300, standard4_7: 320, standard9_14: 450 },
  // Existing zones — Dubai cluster all 300/320/450
  { zoneName: 'Zone 1', basic4_7: 300, standard4_7: 320, standard9_14: 450 },
  { zoneName: 'Zone 2', basic4_7: 300, standard4_7: 320, standard9_14: 450 },
  { zoneName: 'Zone 3', basic4_7: 300, standard4_7: 320, standard9_14: 450 },
  { zoneName: 'Zone 4', basic4_7: 300, standard4_7: 320, standard9_14: 450 },
  // Sharjah / Ajman / RAK / Fujairah
  { zoneName: 'Zone 8',  basic4_7: 375, standard4_7: 380, standard9_14: 500 },
  { zoneName: 'Zone 9',  basic4_7: 400, standard4_7: 400, standard9_14: 525 },
  { zoneName: 'Zone 10', basic4_7: 525, standard4_7: 600, standard9_14: 825 },
  { zoneName: 'Zone 11', basic4_7: 600, standard4_7: 625, standard9_14: 825 },
];

// New zones to create (zoneNumber assignments)
const NEW_ZONES = [
  { name: 'Al Ain',                           description: 'Al Ain city',                                   zoneNumber: 12 },
  { name: 'Yas Island',                       description: 'Yas Island, Abu Dhabi',                         zoneNumber: 13 },
  { name: 'Saadiyat Island',                  description: 'Saadiyat Island, Abu Dhabi',                    zoneNumber: 14 },
  { name: 'Maria Island',                     description: 'Maria Island, Abu Dhabi',                       zoneNumber: 15 },
  { name: 'Al Wathba Desert Resort',          description: 'Al Wathba Desert Resort, Abu Dhabi',            zoneNumber: 16 },
  { name: 'Sir Baniyas Island (Dana Jetty)',  description: 'Sir Baniyas Island via Dana Jetty',             zoneNumber: 17 },
  { name: 'Qasr Al Sarab',                    description: 'Qasr Al Sarab desert resort',                   zoneNumber: 18 },
  { name: 'Umm Al Quwain City Hotels',        description: 'UAQ city hotels',                               zoneNumber: 19 },
  { name: 'Dubai Festival City',              description: 'Dubai Festival City',                           zoneNumber: 20 },
];

async function ensureAuhAirport() {
  const existing = await prisma.zone.findUnique({ where: { name: 'AUH Airport' } });
  if (existing) return existing;
  const auh = await prisma.zone.create({
    data: {
      name: 'AUH Airport',
      description: 'Abu Dhabi International Airport',
      zoneNumber: null,
      isAirport: true,
    },
  });
  console.log('Created AUH Airport zone');
  return auh;
}

async function renameZone7ToAbuDhabiCity() {
  const z7 = await prisma.zone.findUnique({ where: { name: 'Zone 7' } });
  if (!z7) {
    // Already renamed previously
    const existing = await prisma.zone.findUnique({ where: { name: 'Abu Dhabi City' } });
    if (existing) {
      console.log('Abu Dhabi City zone already exists (Zone 7 already renamed)');
      return existing;
    }
    throw new Error('Neither Zone 7 nor Abu Dhabi City zone found');
  }
  const renamed = await prisma.zone.update({
    where: { id: z7.id },
    data: {
      name: 'Abu Dhabi City',
      description: 'Abu Dhabi City',
      // Keep zoneNumber 7
    },
  });
  console.log('Renamed Zone 7 -> Abu Dhabi City');
  return renamed;
}

async function ensureAlAinZoneAndCopyDxbPrices(abuDhabiCity) {
  let alAin = await prisma.zone.findUnique({ where: { name: 'Al Ain' } });
  if (!alAin) {
    alAin = await prisma.zone.create({ data: NEW_ZONES.find((z) => z.name === 'Al Ain') });
    console.log('Created Al Ain zone');

    const dxb = await prisma.zone.findUnique({ where: { name: 'DXB Airport' } });
    if (!dxb) throw new Error('DXB Airport zone missing');

    const dxbToAdc = await prisma.routePrice.findMany({
      where: { fromZoneId: dxb.id, toZoneId: abuDhabiCity.id },
    });
    const adcToDxb = await prisma.routePrice.findMany({
      where: { fromZoneId: abuDhabiCity.id, toZoneId: dxb.id },
    });
    let copied = 0;
    for (const r of dxbToAdc) {
      await prisma.routePrice.create({
        data: {
          fromZoneId: dxb.id,
          toZoneId: alAin.id,
          vehicleId: r.vehicleId,
          priceAED: r.priceAED,
          isPlaceholder: r.isPlaceholder,
        },
      });
      copied++;
    }
    for (const r of adcToDxb) {
      await prisma.routePrice.create({
        data: {
          fromZoneId: alAin.id,
          toZoneId: dxb.id,
          vehicleId: r.vehicleId,
          priceAED: r.priceAED,
          isPlaceholder: r.isPlaceholder,
        },
      });
      copied++;
    }
    console.log(`Copied ${copied} DXB <-> Al Ain prices from Abu Dhabi City`);
  } else {
    console.log('Al Ain zone already exists, skipping DXB copy');
  }
  return alAin;
}

async function ensureNewZones() {
  const created = {};
  for (const z of NEW_ZONES) {
    if (z.name === 'Al Ain') continue; // handled separately
    const existing = await prisma.zone.findUnique({ where: { name: z.name } });
    if (existing) {
      created[z.name] = existing;
      console.log(`Zone exists: ${z.name}`);
      continue;
    }
    const newZone = await prisma.zone.create({ data: z });
    created[z.name] = newZone;
    console.log(`Created zone: ${z.name} (#${z.zoneNumber})`);
  }
  return created;
}

async function getVehiclesByName() {
  const vehicles = await prisma.vehicle.findMany();
  const byName = {};
  for (const v of vehicles) byName[v.name] = v;
  return byName;
}

async function getZonesByName() {
  const zones = await prisma.zone.findMany();
  const byName = {};
  for (const z of zones) byName[z.name] = z;
  return byName;
}

async function upsertRoutePrice(fromZoneId, toZoneId, vehicleId, priceAED) {
  const existing = await prisma.routePrice.findFirst({
    where: { fromZoneId, toZoneId, vehicleId },
  });
  if (existing) {
    await prisma.routePrice.update({
      where: { id: existing.id },
      data: { priceAED, isPlaceholder: false },
    });
  } else {
    await prisma.routePrice.create({
      data: { fromZoneId, toZoneId, vehicleId, priceAED, isPlaceholder: false },
    });
  }
}

async function seedAuhRoutes(auh, zonesByName, vehiclesByName) {
  console.log('\n=== Seeding AUH <-> Zone route prices ===');
  let count = 0;
  for (const row of AUH_PRICES) {
    const zone = zonesByName[row.zoneName];
    if (!zone) {
      console.warn(`WARN: zone not found: ${row.zoneName}`);
      continue;
    }
    const buckets = [
      { vehicles: BASIC_4_7, price: row.basic4_7 },
      { vehicles: STANDARD_4_7, price: row.standard4_7 },
      { vehicles: STANDARD_9_14, price: row.standard9_14 },
    ];
    for (const b of buckets) {
      for (const vname of b.vehicles) {
        const v = vehiclesByName[vname];
        if (!v) {
          console.warn(`WARN: vehicle not found: ${vname}`);
          continue;
        }
        // AUH -> Zone
        await upsertRoutePrice(auh.id, zone.id, v.id, b.price);
        // Zone -> AUH (same price per user)
        await upsertRoutePrice(zone.id, auh.id, v.id, b.price);
        count += 2;
      }
    }
  }
  console.log(`AUH route prices written: ${count}`);
}

async function main() {
  const auh = await ensureAuhAirport();
  const abuDhabiCity = await renameZone7ToAbuDhabiCity();
  await ensureAlAinZoneAndCopyDxbPrices(abuDhabiCity);
  await ensureNewZones();
  const zonesByName = await getZonesByName();
  const vehiclesByName = await getVehiclesByName();
  await seedAuhRoutes(auh, zonesByName, vehiclesByName);
  console.log('\nAUH seed complete.');
}

main()
  .catch((e) => { console.error('AUH seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
