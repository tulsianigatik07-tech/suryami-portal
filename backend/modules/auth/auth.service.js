const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const { sendOtpEmail } = require('../lib/mailer');

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

async function signup(data) {
  // Check if email already exists
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
  });
  if (existing) {
    throw new Error('Email already registered');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(data.password, 10);

  // Create user + wallet in a transaction (atomic: both succeed or both fail)
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: 'AGENT',
      companyName: data.companyName,
      wallet: {
        create: { balance: 0 },
      },
    },
    include: { wallet: true },
  });

  // Generate JWT token
  const token = generateToken(user);

  return {
    token,
    user: sanitizeUser(user),
  };
}

async function login(email, password) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { wallet: true },
  });
  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  const token = generateToken(user);

  return {
    token,
    user: sanitizeUser(user),
  };
}

function generateToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeUser(user) {
  // Never return password hash to the client
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function generateOtpCode() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    const recent = await prisma.passwordResetOtp.findFirst({
      where: { email, used: false },
      orderBy: { createdAt: 'desc' },
    });
    if (recent && Date.now() - recent.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      throw new Error('Please wait a minute before requesting another code');
    }

    await prisma.passwordResetOtp.updateMany({
      where: { email, used: false },
      data: { used: true },
    });

    const code = generateOtpCode();
    const codeHash = await bcrypt.hash(code, 10);

    await prisma.passwordResetOtp.create({
      data: {
        email,
        codeHash,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
    });

    try {
      await sendOtpEmail(email, code);
    } catch (err) {
      console.error('[auth] failed to send OTP email:', err.message);
    }
  }

  return { ok: true };
}

async function findActiveOtp(email) {
  return prisma.passwordResetOtp.findFirst({
    where: { email, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
}

async function verifyOtp(email, code) {
  const otp = await findActiveOtp(email);
  if (!otp) {
    throw new Error('Invalid or expired code');
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.passwordResetOtp.update({
      where: { id: otp.id },
      data: { used: true },
    });
    throw new Error('Too many attempts. Request a new code.');
  }

  const ok = await bcrypt.compare(code, otp.codeHash);
  if (!ok) {
    await prisma.passwordResetOtp.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });
    throw new Error('Invalid or expired code');
  }

  return { ok: true };
}

async function resetPassword(email, code, newPassword) {
  const otp = await findActiveOtp(email);
  if (!otp) {
    throw new Error('Invalid or expired code');
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.passwordResetOtp.update({
      where: { id: otp.id },
      data: { used: true },
    });
    throw new Error('Too many attempts. Request a new code.');
  }

  const ok = await bcrypt.compare(code, otp.codeHash);
  if (!ok) {
    await prisma.passwordResetOtp.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });
    throw new Error('Invalid or expired code');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new Error('Invalid or expired code');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.passwordResetOtp.update({ where: { id: otp.id }, data: { used: true } }),
  ]);

  return { ok: true };
}

module.exports = {
  signup,
  login,
  requestPasswordReset,
  verifyOtp,
  resetPassword,
};