import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { BLOCKED_MESSAGE, requireAuth, signToken } from '../middleware/auth.js';
import { HttpError, badRequest, isNonEmptyString, isValidEmail } from '../utils/http.js';
import { env } from '../config/env.js';

const router = Router();

// Slow down password guessing (skipped in tests)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.authRateLimit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

router.post('/register', authLimiter, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!isNonEmptyString(name, 60)) throw badRequest('Please enter your name');
  if (!isValidEmail(email)) throw badRequest('Please enter a valid email');
  if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
    throw badRequest('Password must be at least 6 characters');
  }

  const normalized = email.trim().toLowerCase();
  if (await User.exists({ email: normalized })) throw new HttpError(409, 'An account with this email already exists');

  // role is never taken from the request body
  const user = await User.create({ name: name.trim(), email: normalized, password });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!isValidEmail(email)) throw badRequest('Please enter a valid email');
  if (typeof password !== 'string' || !password) throw badRequest('Please enter your password');

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Wrong email or password');
  // only revealed after the right password, so it can't be used to probe which emails exist
  if (user.isBlocked) throw new HttpError(403, BLOCKED_MESSAGE);

  res.json({ token: signToken(user), user: user.toPublic() });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

router.put('/me', requireAuth, async (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select('+password');

  if (name !== undefined) {
    if (!isNonEmptyString(name, 60)) throw badRequest('Please enter your name');
    user.name = name.trim();
  }

  // Changing email or password needs the current password
  const passwordOk = async () => typeof currentPassword === 'string' && (await user.checkPassword(currentPassword));

  if (email !== undefined && String(email).trim().toLowerCase() !== user.email) {
    if (!isValidEmail(email)) throw badRequest('Please enter a valid email');
    if (!(await passwordOk())) throw badRequest('Current password is incorrect');
    const normalized = email.trim().toLowerCase();
    if (await User.exists({ email: normalized, _id: { $ne: user._id } })) throw new HttpError(409, 'An account with this email already exists');
    user.email = normalized;
  }

  if (newPassword !== undefined) {
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 100) {
      throw badRequest('New password must be at least 6 characters');
    }
    if (!(await passwordOk())) throw badRequest('Current password is incorrect');
    user.password = newPassword;
  }

  await user.save();
  res.json({ user: user.toPublic() });
});

export default router;
