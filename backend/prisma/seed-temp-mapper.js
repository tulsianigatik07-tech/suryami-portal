// Temp mapper admin — give to the polygon mapper, delete when done.
// Create:  node prisma/seed-temp-mapper.js
// Revoke:  node prisma/seed-temp-mapper.js --delete
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const EMAIL = 'mapper@suryami.com';
const PASSWORD = 'mapper123';

async function main() {
  const remove = process.argv.includes('--delete');

  if (remove) {
    await prisma.user.deleteMany({ where: { email: EMAIL } });
    console.log(`Deleted temp mapper account: ${EMAIL}`);
    return;
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    update: { passwordHash, role: 'ADMIN' },
    create: {
      name: 'Polygon Mapper (temp)',
      email: EMAIL,
      passwordHash,
      role: 'ADMIN',
      companyName: 'Suryami Airport Transfers',
    },
  });

  console.log('Temp mapper ready.');
  console.log(`  Login: ${user.email} / ${PASSWORD}`);
  console.log('  Revoke later: node prisma/seed-temp-mapper.js --delete');
}

main()
  .catch((e) => { console.error('Temp mapper seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
