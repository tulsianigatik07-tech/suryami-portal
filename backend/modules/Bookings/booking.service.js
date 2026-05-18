const prisma = require('../lib/prisma');
const pricingService = require('../pricing/pricing.service');
const { calculateRefund, isWithinComplaintWindow } = require('../pricing/refund.calculator');
const { aedToUsd, DEFAULT_EXCHANGE_RATE } = require('../../src/config/currency');

/**
 * Create a new booking with atomic wallet debit and transaction record.
 * Wallet stored in AED — debits priceAED regardless of display currency.
 */
async function createBooking(userId, bookingData) {
  const {
    bookingType,
    vehicleId,
    fromZoneId,
    toZoneId,
    packageId,
    pickupLocation,
    dropLocation,
    pickupDate,
    passengerName,
    passengerPhone,
    passengerCount,
    flightNumber,
    notes,
    addOns,
    currency = 'AED',
  } = bookingData;

  // Calculate price (AED authoritative)
  const pricingResult = await pricingService.calculatePrice({
    bookingType,
    fromZoneId,
    toZoneId,
    vehicleId,
    packageId,
    currency,
  });

  const priceAED = pricingResult.priceAED;
  const priceUSD = aedToUsd(priceAED);

  // Determine airport direction
  let airportDirection = null;
  let pickupZoneName = null;
  let dropZoneName = null;
  let pickupZoneId = null;
  let dropZoneId = null;

  if (bookingType === 'AIRPORT_TRANSFER') {
    pickupZoneId = fromZoneId;
    dropZoneId = toZoneId;
    pickupZoneName = pricingResult.route.fromZone.name;
    dropZoneName = pricingResult.route.toZone.name;
    if (pricingResult.route.fromZone.isAirport) {
      airportDirection = 'ARRIVAL';
    } else if (pricingResult.route.toZone.isAirport) {
      airportDirection = 'DEPARTURE';
    }
  }

  // Wallet (AED)
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) {
    throw new Error('Wallet not found for user');
  }

  const availableBalance = Number(wallet.balance);
  if (availableBalance < priceAED) {
    throw new Error(
      `Insufficient wallet balance. Available: ${availableBalance} AED, Required: ${priceAED} AED`
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { decrement: priceAED } },
    });

    const booking = await tx.booking.create({
      data: {
        userId,
        bookingType,
        vehicleId,
        pickupZoneId,
        dropZoneId,
        airportDirection,
        packageId: bookingType === 'FULL_DAY' ? packageId : null,
        pickupLocation,
        dropLocation,
        pickupDate: new Date(pickupDate),
        passengerName,
        passengerPhone,
        passengerCount: passengerCount || 1,
        flightNumber: flightNumber || null,
        notes: notes || null,
        addOns: Array.isArray(addOns) ? addOns : [],
        priceAED,
        priceUSD,
        exchangeRate: DEFAULT_EXCHANGE_RATE,
        currency,
        totalPrice: priceAED,
        pickupZone: pickupZoneName,
        dropZone: dropZoneName,
        status: 'PENDING',
      },
      include: {
        vehicle: true,
        package: true,
        pickupZoneRel: true,
        dropZoneRel: true,
      },
    });

    const transaction = await tx.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'DEBIT',
        amount: priceAED,
        status: 'SUCCESS',
        bookingId: booking.id,
      },
    });

    return { booking, wallet: updatedWallet, transaction };
  });

  return result;
}

async function getBookingsByUser(userId, { status, page = 1, limit = 20 } = {}) {
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const where = { userId };
  if (status) {
    where.status = status;
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        vehicle: true,
        package: true,
        pickupZoneRel: true,
        dropZoneRel: true,
      },
      skip,
      take: limitNum,
    }),
    prisma.booking.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limitNum);

  return {
    bookings,
    pagination: { page: pageNum, limit: limitNum, total, totalPages },
  };
}

async function getBookingById(bookingId, userId) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      vehicle: true,
      package: true,
      pickupZoneRel: true,
      dropZoneRel: true,
      transactions: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking || booking.userId !== userId) {
    throw new Error('Booking not found');
  }

  return booking;
}

async function cancelBooking(bookingId, userId, reason) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });

  if (!booking || booking.userId !== userId) {
    throw new Error('Booking not found');
  }

  const blockedStates = ['CANCELLED', 'COMPLETED', 'REFUND_PENDING'];
  if (blockedStates.includes(booking.status)) {
    throw new Error(`Cannot cancel booking with status: ${booking.status}`);
  }

  if (booking.status === 'ONGOING') {
    throw new Error('Cannot cancel a ride that has already started');
  }

  const refundCalc = calculateRefund(booking.pickupDate, booking.totalPrice);

  const result = await prisma.$transaction(async (tx) => {
    const updatedBooking = await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'REFUND_PENDING' },
    });

    const refundRequest = await tx.refundRequest.create({
      data: {
        bookingId,
        agentId: userId,
        requestType: 'CANCELLATION',
        reason,
        suggestedAmount: refundCalc.refundAmount,
        status: 'PENDING',
      },
    });

    return { booking: updatedBooking, refundRequest };
  });

  return {
    booking: result.booking,
    refundRequest: result.refundRequest,
    refundCalculation: refundCalc,
  };
}

async function fileServiceComplaint(bookingId, userId, { reason, suggestedAmount }) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });

  if (!booking || booking.userId !== userId) {
    throw new Error('Booking not found');
  }

  if (booking.status !== 'COMPLETED') {
    throw new Error(`Cannot file complaint: booking status is ${booking.status} (must be COMPLETED)`);
  }

  const existingComplaint = await prisma.refundRequest.findFirst({
    where: { bookingId, requestType: 'SERVICE_ISSUE' },
  });

  if (existingComplaint) {
    throw new Error('A service complaint already exists for this booking');
  }

  if (!isWithinComplaintWindow(booking.pickupDate)) {
    throw new Error('Complaint window expired. Service complaints must be filed within 24 hours of pickup.');
  }

  const totalPrice = Number(booking.totalPrice);
  const requestedAmount = Number(suggestedAmount);
  if (requestedAmount > totalPrice) {
    throw new Error(`suggestedAmount (${requestedAmount}) cannot exceed booking totalPrice (${totalPrice})`);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedBooking = await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'REFUND_PENDING' },
    });

    const refundRequest = await tx.refundRequest.create({
      data: {
        bookingId,
        agentId: userId,
        requestType: 'SERVICE_ISSUE',
        reason,
        suggestedAmount: requestedAmount,
        status: 'PENDING',
      },
    });

    return { booking: updatedBooking, refundRequest };
  });

  return result;
}

module.exports = {
  createBooking,
  getBookingsByUser,
  getBookingById,
  cancelBooking,
  fileServiceComplaint,
};
