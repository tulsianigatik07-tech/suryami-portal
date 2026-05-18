const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const ZONES = [
  { name: 'DXB Airport', description: 'Dubai International Airport', zoneNumber: null, isAirport: true },
  { name: 'Zone 1', description: 'Deira / Bur Dubai / Port Rashid / Satwa / Jumeirah-1', zoneNumber: 1, isAirport: false },
  { name: 'Zone 2', description: 'SZR / Downtown / Jumeirah Beach Hotels / Silicon Oasis / International City', zoneNumber: 2, isAirport: false },
  { name: 'Zone 3', description: 'Al Barsha / Palm Jumeirah / Marina / JLT / Dubai Land', zoneNumber: 3, isAirport: false },
  { name: 'Zone 4', description: 'Jebel Ali Hotels / Jebel Ali Port / Gardens / DIP / JVC / IMG', zoneNumber: 4, isAirport: false },
  { name: 'Zone 5', description: 'Al Maktoum APT (DWC) / Lapita / Al Sahar / Gantooth', zoneNumber: 5, isAirport: false },
  { name: 'Zone 6', description: 'Bab Al Shams / Al Maha', zoneNumber: 6, isAirport: false },
  { name: 'Zone 7', description: 'Abu Dhabi / Al Ain', zoneNumber: 7, isAirport: false },
  { name: 'Zone 8', description: 'Sharjah', zoneNumber: 8, isAirport: false },
  { name: 'Zone 9', description: 'Ajman', zoneNumber: 9, isAirport: false },
  { name: 'Zone 10', description: 'Ras Al Khaimah (RAK)', zoneNumber: 10, isAirport: false },
  { name: 'Zone 11', description: 'Fujairah / Khorfakkan / Dibba', zoneNumber: 11, isAirport: false },
];

const VEHICLES = [
  { name: 'Lexus', category: 'LUXURY', seatingCapacity: 2, displayOrder: 1, description: 'Premium luxury sedan' },
  { name: 'Highlander', category: 'SUV', seatingCapacity: 4, displayOrder: 2, description: 'Mid-size SUV' },
  { name: 'Mercedes V-Class', category: 'VAN', seatingCapacity: 5, displayOrder: 3, description: 'Premium MPV with extra space' },
  { name: 'BMW 7 Series (2022-23)', category: 'LUXURY', seatingCapacity: 2, displayOrder: 4, description: 'Executive luxury sedan' },
  { name: 'Mercedes S-Class (2022-23)', category: 'LUXURY', seatingCapacity: 2, displayOrder: 5, description: 'Top-tier luxury sedan' },
  { name: 'Cadillac 2020', category: 'SUV', seatingCapacity: 7, displayOrder: 6, description: 'Full-size luxury SUV' },
  { name: 'Cadillac 2023-24', category: 'SUV', seatingCapacity: 7, displayOrder: 7, description: 'Latest model luxury SUV' },
  { name: 'GMC Yukon', category: 'SUV', seatingCapacity: 7, displayOrder: 8, description: 'Premium full-size SUV' },
  { name: 'Tesla Model 3', category: 'SEDAN', seatingCapacity: 3, displayOrder: 9, description: 'Electric premium sedan' },
  { name: 'Hiace', category: 'VAN', seatingCapacity: 12, displayOrder: 10, description: 'Group van' },
];

// Vehicle multipliers for placeholder zone-zone pricing
const VEHICLE_MULTIPLIERS = {
  'Lexus': 1.0,
  'Highlander': 1.5,
  'Mercedes V-Class': 2.0,
  'BMW 7 Series (2022-23)': 4.0,
  'Mercedes S-Class (2022-23)': 5.5,
  'Cadillac 2020': 3.5,
  'Cadillac 2023-24': 4.0,
  'GMC Yukon': 3.0,
  'Tesla Model 3': 1.2,
  'Hiace': 3.5,
};

// DXB <-> Zone pricing: { zoneNumber: { vehicleName: { arrival, departure } } }
// arrival = DXB -> Zone, departure = Zone -> DXB
const DXB_PRICES = {
  1: {
    'Lexus':                     { arrival: 90,  departure: 80 },
    'Highlander':                { arrival: 140, departure: 120 },
    'Mercedes V-Class':          { arrival: 180, departure: 175 },
    'BMW 7 Series (2022-23)':    { arrival: 300, departure: 300 },
    'Mercedes S-Class (2022-23)':{ arrival: 500, departure: 500 },
    'Cadillac 2020':             { arrival: 250, departure: 250 },
    'Cadillac 2023-24':          { arrival: 300, departure: 300 },
    'GMC Yukon':                 { arrival: 220, departure: 220 },
    'Tesla Model 3':             { arrival: 100, departure: 100 },
    'Hiace':                     { arrival: 250, departure: 250 },
  },
  2: {
    'Lexus':                     { arrival: 100, departure: 90 },
    'Highlander':                { arrival: 150, departure: 130 },
    'Mercedes V-Class':          { arrival: 200, departure: 195 },
    'BMW 7 Series (2022-23)':    { arrival: 400, departure: 400 },
    'Mercedes S-Class (2022-23)':{ arrival: 600, departure: 600 },
    'Cadillac 2020':             { arrival: 300, departure: 300 },
    'Cadillac 2023-24':          { arrival: 400, departure: 400 },
    'GMC Yukon':                 { arrival: 240, departure: 240 },
    'Tesla Model 3':             { arrival: 130, departure: 120 },
    'Hiace':                     { arrival: 300, departure: 300 },
  },
  3: {
    'Lexus':                     { arrival: 110, departure: 100 },
    'Highlander':                { arrival: 150, departure: 150 },
    'Mercedes V-Class':          { arrival: 250, departure: 245 },
    'BMW 7 Series (2022-23)':    { arrival: 500, departure: 500 },
    'Mercedes S-Class (2022-23)':{ arrival: 600, departure: 600 },
    'Cadillac 2020':             { arrival: 350, departure: 350 },
    'Cadillac 2023-24':          { arrival: 400, departure: 400 },
    'GMC Yukon':                 { arrival: 280, departure: 280 },
    'Tesla Model 3':             { arrival: 150, departure: 140 },
    'Hiace':                     { arrival: 350, departure: 350 },
  },
  4: {
    'Lexus':                     { arrival: 160, departure: 150 },
    'Highlander':                { arrival: 175, departure: 170 },
    'Mercedes V-Class':          { arrival: 300, departure: 295 },
    'BMW 7 Series (2022-23)':    { arrival: 600, departure: 600 },
    'Mercedes S-Class (2022-23)':{ arrival: 600, departure: 600 },
    'Cadillac 2020':             { arrival: 350, departure: 350 },
    'Cadillac 2023-24':          { arrival: 450, departure: 450 },
    'GMC Yukon':                 { arrival: 360, departure: 360 },
    'Tesla Model 3':             { arrival: 175, departure: 150 },
    'Hiace':                     { arrival: 400, departure: 400 },
  },
  5: {
    'Lexus':                     { arrival: 175, departure: 170 },
    'Highlander':                { arrival: 175, departure: 170 },
    'Mercedes V-Class':          { arrival: 300, departure: 295 },
    'BMW 7 Series (2022-23)':    { arrival: 600, departure: 600 },
    'Mercedes S-Class (2022-23)':{ arrival: 700, departure: 700 },
    'Cadillac 2020':             { arrival: 500, departure: 500 },
    'Cadillac 2023-24':          { arrival: 700, departure: 700 },
    'GMC Yukon':                 { arrival: 390, departure: 390 },
    'Tesla Model 3':             { arrival: 200, departure: 180 },
    'Hiace':                     { arrival: 450, departure: 450 },
  },
  6: {
    'Lexus':                     { arrival: 250, departure: 230 },
    'Highlander':                { arrival: 250, departure: 220 },
    'Mercedes V-Class':          { arrival: 350, departure: 345 },
    'BMW 7 Series (2022-23)':    { arrival: 700, departure: 700 },
    'Mercedes S-Class (2022-23)':{ arrival: 700, departure: 700 },
    'Cadillac 2020':             { arrival: 600, departure: 600 },
    'Cadillac 2023-24':          { arrival: 800, departure: 800 },
    'GMC Yukon':                 { arrival: 525, departure: 525 },
    'Tesla Model 3':             { arrival: 500, departure: 500 },
    'Hiace':                     { arrival: 500, departure: 500 },
  },
  7: {
    'Lexus':                     { arrival: 350, departure: 300 },
    'Highlander':                { arrival: 450, departure: 400 },
    'Mercedes V-Class':          { arrival: 600, departure: 595 },
    'BMW 7 Series (2022-23)':    { arrival: 700, departure: 700 },
    'Mercedes S-Class (2022-23)':{ arrival: 1000, departure: 1000 },
    'Cadillac 2020':             { arrival: 700, departure: 700 },
    'Cadillac 2023-24':          { arrival: 1000, departure: 1000 },
    'GMC Yukon':                 { arrival: 590, departure: 590 },
    'Tesla Model 3':             { arrival: 600, departure: 600 },
    'Hiace':                     { arrival: 700, departure: 700 },
  },
  8: {
    'Lexus':                     { arrival: 250, departure: 200 },
    'Highlander':                { arrival: 300, departure: 250 },
    'Mercedes V-Class':          { arrival: 400, departure: 395 },
    'BMW 7 Series (2022-23)':    { arrival: 700, departure: 700 },
    'Mercedes S-Class (2022-23)':{ arrival: 800, departure: 800 },
    'Cadillac 2020':             { arrival: 350, departure: 350 },
    'Cadillac 2023-24':          { arrival: 500, departure: 500 },
    'GMC Yukon':                 { arrival: 500, departure: 500 },
    'Tesla Model 3':             { arrival: 600, departure: 600 },
    'Hiace':                     { arrival: 600, departure: 600 },
  },
  9: {
    'Lexus':                     { arrival: 250, departure: 200 },
    'Highlander':                { arrival: 300, departure: 250 },
    'Mercedes V-Class':          { arrival: 400, departure: 395 },
    'BMW 7 Series (2022-23)':    { arrival: 700, departure: 700 },
    'Mercedes S-Class (2022-23)':{ arrival: 800, departure: 800 },
    'Cadillac 2020':             { arrival: 400, departure: 400 },
    'Cadillac 2023-24':          { arrival: 500, departure: 500 },
    'GMC Yukon':                 { arrival: 500, departure: 500 },
    'Tesla Model 3':             { arrival: 600, departure: 600 },
    'Hiace':                     { arrival: 600, departure: 600 },
  },
  10: {
    'Lexus':                     { arrival: 350, departure: 300 },
    'Highlander':                { arrival: 500, departure: 450 },
    'Mercedes V-Class':          { arrival: 600, departure: 595 },
    'BMW 7 Series (2022-23)':    { arrival: 700, departure: 700 },
    'Mercedes S-Class (2022-23)':{ arrival: 800, departure: 800 },
    'Cadillac 2020':             { arrival: 700, departure: 700 },
    'Cadillac 2023-24':          { arrival: 1000, departure: 1000 },
    'GMC Yukon':                 { arrival: 540, departure: 540 },
    'Tesla Model 3':             { arrival: 600, departure: 600 },
    'Hiace':                     { arrival: 700, departure: 700 },
  },
  11: {
    'Lexus':                     { arrival: 400, departure: 350 },
    'Highlander':                { arrival: 500, departure: 450 },
    'Mercedes V-Class':          { arrival: 700, departure: 695 },
    'BMW 7 Series (2022-23)':    { arrival: 700, departure: 700 },
    'Mercedes S-Class (2022-23)':{ arrival: 800, departure: 800 },
    'Cadillac 2020':             { arrival: 700, departure: 700 },
    'Cadillac 2023-24':          { arrival: 1000, departure: 1000 },
    'GMC Yukon':                 { arrival: 590, departure: 590 },
    'Tesla Model 3':             { arrival: 700, departure: 700 },
    'Hiace':                     { arrival: 700, departure: 700 },
  },
};

const PACKAGES = [
  { name: 'Half Day Dubai City Tour', description: '5 hours of chauffeur service within Dubai', durationHours: 5, displayOrder: 1 },
  { name: 'Full Day Dubai City Tour', description: '10 hours of chauffeur service within Dubai', durationHours: 10, displayOrder: 2 },
  { name: 'Full Day City Tour with Other Emirates', description: '10 hours including travel to other emirates', durationHours: 10, displayOrder: 3 },
];

const PACKAGE_PRICES = {
  'Half Day Dubai City Tour': {
    'Lexus': 500,
    'Highlander': 500,
    'Mercedes V-Class': 750,
    'BMW 7 Series (2022-23)': 900,
    'Mercedes S-Class (2022-23)': 1100,
    'Cadillac 2020': 700,
    'Cadillac 2023-24': 900,
    'GMC Yukon': 750,
    'Tesla Model 3': 600,
    'Hiace': 600,
  },
  'Full Day Dubai City Tour': {
    'Lexus': 800,
    'Highlander': 1000,
    'Mercedes V-Class': 1200,
    'BMW 7 Series (2022-23)': 1400,
    'Mercedes S-Class (2022-23)': 2000,
    'Cadillac 2020': 1400,
    'Cadillac 2023-24': 1600,
    'GMC Yukon': 1300,
    'Tesla Model 3': 1200,
    'Hiace': 1000,
  },
  'Full Day City Tour with Other Emirates': {
    'Lexus': 1000,
    'Highlander': 1200,
    'Mercedes V-Class': 1400,
    'BMW 7 Series (2022-23)': 1600,
    'Mercedes S-Class (2022-23)': 2200,
    'Cadillac 2020': 1600,
    'Cadillac 2023-24': 1800,
    'GMC Yukon': 1400,
    'Tesla Model 3': 1400,
    'Hiace': 1200,
  },
};

async function clearOldData() {
  console.log('\n=== Clearing old data (keeping users + wallets) ===');
  // Order matters: leaf tables first
  await prisma.transaction.deleteMany({ where: { bookingId: { not: null } } });
  await prisma.refundRequest.deleteMany({});
  await prisma.rideTracking.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.routePrice.deleteMany({});
  await prisma.packagePrice.deleteMany({});
  await prisma.package.deleteMany({});
  await prisma.vehicle.deleteMany({});
  await prisma.zone.deleteMany({});
  console.log('Cleared bookings, transactions, refunds, route prices, packages, vehicles, zones');
}

async function seedAdmin() {
  const adminPassword = 'admin123';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@suryami.com' },
    update: {},
    create: {
      name: 'Suryami Admin',
      email: 'admin@suryami.com',
      passwordHash,
      role: 'ADMIN',
      companyName: 'Suryami Airport Transfers',
    },
  });

  console.log(`Admin: ${admin.email}`);
  return admin;
}

async function seedZones() {
  console.log('\n=== Seeding zones ===');
  const created = {};
  for (const z of ZONES) {
    const zone = await prisma.zone.create({ data: z });
    created[zone.name] = zone;
    console.log(`Zone: ${zone.name} (${zone.description})`);
  }
  return created;
}

async function seedVehicles() {
  console.log('\n=== Seeding vehicles ===');
  const created = {};
  for (const v of VEHICLES) {
    const vehicle = await prisma.vehicle.create({ data: v });
    created[vehicle.name] = vehicle;
    console.log(`Vehicle: ${vehicle.name} (${vehicle.category}, seats ${vehicle.seatingCapacity})`);
  }
  return created;
}

async function seedDxbRoutes(zonesByName, vehiclesByName) {
  console.log('\n=== Seeding DXB <-> Zone route prices ===');
  const dxb = zonesByName['DXB Airport'];
  let count = 0;
  for (const [zoneNum, vehicleMap] of Object.entries(DXB_PRICES)) {
    const zone = zonesByName[`Zone ${zoneNum}`];
    for (const [vehicleName, prices] of Object.entries(vehicleMap)) {
      const vehicle = vehiclesByName[vehicleName];
      // Arrival: DXB -> Zone
      await prisma.routePrice.create({
        data: {
          fromZoneId: dxb.id,
          toZoneId: zone.id,
          vehicleId: vehicle.id,
          priceAED: prices.arrival,
          isPlaceholder: false,
        },
      });
      // Departure: Zone -> DXB
      await prisma.routePrice.create({
        data: {
          fromZoneId: zone.id,
          toZoneId: dxb.id,
          vehicleId: vehicle.id,
          priceAED: prices.departure,
          isPlaceholder: false,
        },
      });
      count += 2;
    }
  }
  console.log(`DXB route prices: ${count}`);
  return count;
}

async function seedZoneToZonePlaceholders(zonesByName, vehiclesByName) {
  console.log('\n=== Seeding zone-to-zone placeholder prices ===');
  const numberedZones = Object.values(zonesByName).filter((z) => !z.isAirport);
  let count = 0;
  for (const fromZone of numberedZones) {
    for (const toZone of numberedZones) {
      if (fromZone.id === toZone.id) continue;
      for (const vehicle of Object.values(vehiclesByName)) {
        const multiplier = VEHICLE_MULTIPLIERS[vehicle.name];
        const priceAED = (fromZone.zoneNumber + toZone.zoneNumber) * 25 * multiplier;
        await prisma.routePrice.create({
          data: {
            fromZoneId: fromZone.id,
            toZoneId: toZone.id,
            vehicleId: vehicle.id,
            priceAED,
            isPlaceholder: true,
          },
        });
        count += 1;
      }
    }
  }
  console.log(`Zone-to-zone placeholder prices: ${count}`);
  return count;
}

async function seedPackages() {
  console.log('\n=== Seeding packages ===');
  const created = {};
  for (const p of PACKAGES) {
    const pkg = await prisma.package.create({ data: p });
    created[pkg.name] = pkg;
    console.log(`Package: ${pkg.name} (${pkg.durationHours}h)`);
  }
  return created;
}

async function seedPackagePrices(packagesByName, vehiclesByName) {
  console.log('\n=== Seeding package prices ===');
  let count = 0;
  for (const [pkgName, vehicleMap] of Object.entries(PACKAGE_PRICES)) {
    const pkg = packagesByName[pkgName];
    for (const [vehicleName, priceAED] of Object.entries(vehicleMap)) {
      const vehicle = vehiclesByName[vehicleName];
      await prisma.packagePrice.create({
        data: {
          packageId: pkg.id,
          vehicleId: vehicle.id,
          priceAED,
        },
      });
      count += 1;
    }
  }
  console.log(`Package prices: ${count}`);
  return count;
}

async function main() {
  await clearOldData();
  await seedAdmin();
  const zonesByName = await seedZones();
  const vehiclesByName = await seedVehicles();
  const dxbCount = await seedDxbRoutes(zonesByName, vehiclesByName);
  const placeholderCount = await seedZoneToZonePlaceholders(zonesByName, vehiclesByName);
  const packagesByName = await seedPackages();
  const packagePriceCount = await seedPackagePrices(packagesByName, vehiclesByName);

  console.log('\n=== Summary ===');
  console.log(`Zones: ${Object.keys(zonesByName).length}`);
  console.log(`Vehicles: ${Object.keys(vehiclesByName).length}`);
  console.log(`DXB Route Prices: ${dxbCount}`);
  console.log(`Placeholder Zone-Zone Prices: ${placeholderCount}`);
  console.log(`Packages: ${Object.keys(packagesByName).length}`);
  console.log(`Package Prices: ${packagePriceCount}`);
  console.log(`Total Route Prices: ${dxbCount + placeholderCount}`);
  console.log('\nSeed complete.');
  console.log('Admin login: admin@suryami.com / admin123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
