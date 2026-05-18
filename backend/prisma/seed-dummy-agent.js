const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const email = 'agent@demo.com';
  const password = 'agent123';
  const passwordHash = await bcrypt.hash(password, 10);

  const agent = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'AGENT' },
    create: {
      name: 'Demo Agent',
      email,
      passwordHash,
      role: 'AGENT',
      companyName: 'Demo Travel Co',
      wallet: { create: { balance: 10000 } },
    },
    include: { wallet: true },
  });

  console.log('Dummy agent ready:');
  console.log(`  email:    ${agent.email}`);
  console.log(`  password: ${password}`);
  console.log(`  role:     ${agent.role}`);
  console.log(`  wallet:   AED ${agent.wallet?.balance ?? 0}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
