import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getEnvConfig } from '../config/env.js';
import { validateLoginInput, validateRegisterInput } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

function signAccessToken(user) {
  const { jwtSecret, jwtExpiresIn } = getEnvConfig();
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role } = validateRegisterInput(req.body);
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_IN_USE');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash, role });
    const token = signAccessToken(user);

    res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = validateLoginInput(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const token = signAccessToken(user);
    res.status(200).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req, res) {
  res.status(200).json({ user: req.user });
}
