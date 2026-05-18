const prisma = require('../../lib/prisma');

/**
 * List paginated refund requests for admin, with optional status filter.
 */
async function listRefundRequests({ status, page = 1, limit = 20 } = {}) {
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (status) {
    where.status = status;
  }

  const [refunds, total] = await Promise.all([
    prisma.refundRequest.findMany({
      where,
      include: {
        booking: {
          select: {
            id: true,
            bookingType: true,
            pickupLocation: true,
            dropLocation: true,
            pickupDate: true,
            passengerName: true,
            totalPrice: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    }),
    prisma.refundRequest.count({ where }),
  ]);

  return {
    refunds,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
}

/**
 * Get a single refund request by ID with full booking + transaction details.
 */
async function getRefundRequestById(refundId) {
  const refund = await prisma.refundRequest.findUnique({
    where: { id: refundId },
    include: {
      booking: true,
      transactions: true,
    },
  });

  if (!refund) {
    throw new Error('Refund request not found');
  }

  return refund;
}

/**
 * Approve a refund: credits the agent's wallet, marks refund APPROVED, booking CANCELLED.
 * All atomic.
 */
async function approveRefund(refundId, adminId, { approvedAmount, adminNote } = {}) {
  const refund = await prisma.refundRequest.findUnique({
    where: { id: refundId },
    include: { booking: true },
  });

  if (!refund) {
    throw new Error('Refund request not found');
  }

  if (refund.status !== 'PENDING') {
    throw new Error(`Cannot approve: refund is already ${refund.status}`);
  }

  // Use admin-provided amount, otherwise use the suggested amount from cancellation tier
  const finalAmount = approvedAmount !== undefined
    ? Number(approvedAmount)
    : Number(refund.suggestedAmount);

  if (finalAmount < 0) {
    throw new Error('approvedAmount cannot be negative');
  }

  // Find the agent's wallet (refund.agentId is the agent userId)
  const wallet = await prisma.wallet.findUnique({
    where: { userId: refund.agentId },
  });

  if (!wallet) {
    throw new Error('Agent wallet not found');
  }

  // Atomic: credit wallet + create transaction + update refund + update booking
  const result = await prisma.$transaction(async (tx) => {
    let updatedWallet = wallet;
    let transaction = null;

    // Only credit + create transaction if amount > 0
    if (finalAmount > 0) {
      updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: finalAmount } },
      });

      transaction = await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'CREDIT_REFUND',
          amount: finalAmount,
          status: 'SUCCESS',
          bookingId: refund.bookingId,
          refundRequestId: refund.id,
        },
      });
    }

    const updatedRefund = await tx.refundRequest.update({
      where: { id: refundId },
      data: {
        status: 'APPROVED',
        approvedAmount: finalAmount,
        adminId,
        adminNote: adminNote || null,
        reviewedAt: new Date(),
      },
    });

    const updatedBooking = await tx.booking.update({
      where: { id: refund.bookingId },
      data: { status: 'CANCELLED' },
    });

    return {
      refund: updatedRefund,
      booking: updatedBooking,
      wallet: updatedWallet,
      transaction,
    };
  });

  return result;
}

/**
 * Reject a refund: no money returned, booking still cancelled, refund marked REJECTED.
 */
async function rejectRefund(refundId, adminId, { adminNote }) {
  const refund = await prisma.refundRequest.findUnique({
    where: { id: refundId },
  });

  if (!refund) {
    throw new Error('Refund request not found');
  }

  if (refund.status !== 'PENDING') {
    throw new Error(`Cannot reject: refund is already ${refund.status}`);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedRefund = await tx.refundRequest.update({
      where: { id: refundId },
      data: {
        status: 'REJECTED',
        adminId,
        adminNote,
        reviewedAt: new Date(),
      },
    });

    const updatedBooking = await tx.booking.update({
      where: { id: refund.bookingId },
      data: { status: 'CANCELLED' },
    });

    return { refund: updatedRefund, booking: updatedBooking };
  });

  return result;
}

module.exports = {
  listRefundRequests,
  getRefundRequestById,
  approveRefund,
  rejectRefund,
};
