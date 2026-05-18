const authService = require('./auth.service');
const {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
} = require('./auth.validation');

async function signup(req, res) {
  try {
    const { error, value } = signupSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await authService.signup(value);
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function login(req, res) {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await authService.login(value.email, value.password);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(401).json({ error: err.message });
  }
}

async function forgotPassword(req, res) {
  try {
    const { error, value } = forgotPasswordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    await authService.requestPasswordReset(value.email);
    return res.status(200).json({
      message: 'If an account exists for this email, a code has been sent.',
    });
  } catch (err) {
    return res.status(429).json({ error: err.message });
  }
}

async function verifyOtp(req, res) {
  try {
    const { error, value } = verifyOtpSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    await authService.verifyOtp(value.email, value.code);
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function resetPassword(req, res) {
  try {
    const { error, value } = resetPasswordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    await authService.resetPassword(value.email, value.code, value.newPassword);
    return res.status(200).json({ message: 'Password reset successful' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

module.exports = { signup, login, forgotPassword, verifyOtp, resetPassword };