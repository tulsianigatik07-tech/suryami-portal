const prisma = require('../../lib/prisma');

/**
 * Move booking through lifecycle states with strict transition rules.
 */
async function transitionBookingStatus(bookingId, fromStatuses, toStatus) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  });

  if (!booking) {
    throw new Error('Booking not found');
  }

  if (!fromStatuses.includes(booking.status)) {
    throw new Error(
      `Cannot transition to ${toStatus}: booking is ${booking.status} (must be one of: ${fromStatuses.join(', ')})`
    );
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: toStatus },
  });

  return updated;
}

async function confirmBooking(bookingId) {
  return transitionBookingStatus(bookingId, ['PENDING'], 'CONFIRMED');
}

async function startBooking(bookingId) {
  return transitionBookingStatus(bookingId, ['CONFIRMED'], 'ONGOING');
}

async function completeBooking(bookingId) {
  return transitionBookingStatus(bookingId, ['ONGOING'], 'COMPLETED');
}

/**
 * Admin lists ALL bookings (across all agents).
 */
async function listAllBookings({
  status,
  bookingType,
  userId,
  bookingDateFrom,
  bookingDateTo,
  pickupDateFrom,
  pickupDateTo,
  hasChildSeat,
  page = 1,
  limit = 20,
} = {}) {
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (status) where.status = status;
  if (bookingType) where.bookingType = bookingType;
  if (userId) where.userId = userId;

  if (bookingDateFrom || bookingDateTo) {
    where.createdAt = {
      ...(bookingDateFrom && { gte: new Date(bookingDateFrom) }),
      ...(bookingDateTo && { lte: new Date(bookingDateTo) }),
    };
  }

  if (pickupDateFrom || pickupDateTo) {
    where.pickupDate = {
      ...(pickupDateFrom && { gte: new Date(pickupDateFrom) }),
      ...(pickupDateTo && { lte: new Date(pickupDateTo) }),
    };
  }

  if (hasChildSeat === true) {
    where.addOns = { has: 'CHILD_SEAT' };
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true, companyName: true },
        },
        vehicle: true,
        package: true,
        pickupZoneRel: true,
        dropZoneRel: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    bookings,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
}

/**
 * Admin gets a single booking with full context.
 */
async function getBookingByIdAsAdmin(bookingId) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      user: {
        select: { id: true, name: true, email: true, companyName: true },
      },
      vehicle: true,
      package: true,
      pickupZoneRel: true,
      dropZoneRel: true,
      transactions: { orderBy: { createdAt: 'desc' } },
      refundRequests: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking) {
    throw new Error('Booking not found');
  }

  return booking;
}

/**
 * Company-initiated cancellation (existing — kept).
 */
async function companyCancelBooking(bookingId, adminId, { reason, adminNote }) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });

  if (!booking) {
    throw new Error('Booking not found');
  }

  const blockedStates = ['CANCELLED', 'COMPLETED', 'REFUND_PENDING'];
  if (blockedStates.includes(booking.status)) {
    throw new Error(`Cannot cancel: booking is already ${booking.status}`);
  }

  const wallet = await prisma.wallet.findUnique({ where: { userId: booking.userId } });
  if (!wallet) {
    throw new Error('Agent wallet not found');
  }

  const refundAmount = Number(booking.totalPrice);

  const result = await prisma.$transaction(async (tx) => {
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: refundAmount } },
    });

    const refundRequest = await tx.refundRequest.create({
      data: {
        bookingId,
        agentId: booking.userId,
        requestType: 'COMPANY_CANCELLATION',
        reason,
        suggestedAmount: refundAmount,
        approvedAmount: refundAmount,
        status: 'APPROVED',
        adminId,
        adminNote: adminNote || null,
        reviewedAt: new Date(),
      },
    });

    const transaction = await tx.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'CREDIT_REFUND',
        amount: refundAmount,
        status: 'SUCCESS',
        bookingId,
        refundRequestId: refundRequest.id,
      },
    });

    const updatedBooking = await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });

    return {
      booking: updatedBooking,
      refundRequest,
      wallet: updatedWallet,
      transaction,
    };
  });

  return result;
}

module.exports = {
  confirmBooking,
  startBooking,
  completeBooking,
  listAllBookings,
  getBookingByIdAsAdmin,
  companyCancelBooking,
};
