const prisma = require('../lib/prisma');

async function getWallet(userId) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
    include: {
      transactions: {
        orderBy: { createdAt: 'desc' },
        take: 50,
      },
    },
  });

  if (!wallet) {
    throw new Error('Wallet not found');
  }

  return wallet;
}

async function topupMock(userId, amount) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
  });

  if (!wallet) {
    throw new Error('Wallet not found');
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
    });

    const transaction = await tx.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'CREDIT',
        amount: amount,
        status: 'SUCCESS',
      },
    });

    return { wallet: updatedWallet, transaction };
  });

  return result;
}

module.exports = { getWallet, topupMock };