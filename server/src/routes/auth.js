import crypto from 'node:crypto';
import { Router } from 'express';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { User } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

let firebaseAdminReady = false;
if (getApps().length === 0 && process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    initializeApp({ credential: cert(serviceAccount) });
    firebaseAdminReady = true;
  } catch (err) {
    console.warn('[AUTH] Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON:', err.message);
  }
} else if (getApps().length > 0) {
  firebaseAdminReady = true;
}

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

function generateOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function normalizeIdentifier(identifier = '') {
  const trimmed = String(identifier).trim();
  if (trimmed.includes('@')) {
    return { email: trimmed.toLowerCase(), phone: null };
  }
  return { email: null, phone: trimmed };
}

async function findByIdentifier(identifier) {
  const { email, phone } = normalizeIdentifier(identifier);
  if (email) return User.findOne({ email }).select('+otpCodeHash +otpExpiresAt');
  if (phone) return User.findOne({ phone }).select('+otpCodeHash +otpExpiresAt');
  return null;
}

/* Unified Login (same panel for Admin & User) */
router.post('/login', async (req, res) => {
  try {
    const { identifier, email, phone, password } = req.body || {};
    const target = identifier || email || phone;
    if (!target || !password) {
      return res.status(400).json({ error: 'Email/phone and password are required.' });
    }

    const user = await findByIdentifier(target);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const valid = await user.matchPassword(password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    user.lastLoginAt = new Date();
    user.lastActiveAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* User-Only Registration (Admin registration strictly blocked) */
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password, company, role } = req.body || {};
    if (role && role !== 'user') {
      return res.status(403).json({
        error: 'Admin registration is disabled. Only one admin account is allowed.',
      });
    }
    if (!name || (!email && !phone) || !password) {
      return res.status(400).json({ error: 'Name, email or phone, and password are required.' });
    }
    const strongPw = /^[A-Z](?=.*\d)(?=.*[^A-Za-z0-9]).{7,}$/;
    if (!strongPw.test(password)) {
      return res.status(400).json({
        error: 'Password must be at least 8 characters, start with a capital letter, and include 1 number and 1 special sign.',
      });
    }

    if (email) {
      const existsEmail = await User.findOne({ email: email.toLowerCase().trim() });
      if (existsEmail) return res.status(409).json({ error: 'Email is already registered.' });
    }
    if (phone) {
      const existsPhone = await User.findOne({ phone: phone.trim() });
      if (existsPhone) return res.status(409).json({ error: 'Phone number is already registered.' });
    }

    const otp = generateOtpCode();
    const user = await User.create({
      name: name.trim(),
      email: email ? email.toLowerCase().trim() : undefined,
      phone: phone ? phone.trim() : undefined,
      password,
      company: company || '',
      role: 'user',
      authProvider: phone && !email ? 'phone' : 'local',
      isVerified: false,
      otpCodeHash: hashOtp(otp),
      otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    return res.status(201).json({
      message: 'Account created. Please verify the 6-digit OTP to activate.',
      requiresOtp: true,
      identifier: user.email || user.phone,
      devOtp: process.env.NODE_ENV === 'production' ? undefined : otp,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Send OTP (Email or Phone) */
router.post('/otp/send', async (req, res) => {
  try {
    const { identifier, name } = req.body || {};
    if (!identifier) {
      return res.status(400).json({ error: 'Email or phone number is required.' });
    }

    let user = await findByIdentifier(identifier);
    const { email, phone } = normalizeIdentifier(identifier);

    if (!user) {
      if (!phone && !email) {
        return res.status(400).json({ error: 'Invalid email or phone number.' });
      }
      user = await User.create({
        name: name?.trim() || (phone ? `Pilot ${phone.slice(-4)}` : email.split('@')[0]),
        email: email || undefined,
        phone: phone || undefined,
        role: 'user',
        authProvider: phone ? 'phone' : 'local',
        isVerified: false,
      });
    }

    const otp = generateOtpCode();
    user.otpCodeHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    return res.json({
      ok: true,
      message: `OTP sent to ${identifier}. Valid for 10 minutes.`,
      devOtp: process.env.NODE_ENV === 'production' ? undefined : otp,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Verify OTP & Issue Session Token */
router.post('/otp/verify', async (req, res) => {
  try {
    const { identifier, otp } = req.body || {};
    if (!identifier || !otp) {
      return res.status(400).json({ error: 'Identifier and 6-digit OTP are required.' });
    }

    const user = await findByIdentifier(identifier);
    if (!user || !user.otpCodeHash || !user.otpExpiresAt) {
      return res.status(400).json({ error: 'No active OTP found. Please request a new OTP.' });
    }

    if (user.otpExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (hashOtp(String(otp).trim()) !== user.otpCodeHash) {
      return res.status(401).json({ error: 'Invalid OTP code.' });
    }

    user.isVerified = true;
    user.otpCodeHash = undefined;
    user.otpExpiresAt = undefined;
    user.lastLoginAt = new Date();
    user.lastActiveAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Firebase Sync (Google, Facebook, Phone Auth) */
router.post('/firebase-sync', async (req, res) => {
  try {
    const { idToken, name, email, phone, avatar, provider, firebaseUid } = req.body || {};

    let verifiedUid = firebaseUid;
    let verifiedEmail = email ? email.toLowerCase().trim() : undefined;
    let verifiedPhone = phone ? phone.trim() : undefined;

    if (firebaseAdminReady && idToken) {
      const decoded = await getAuth().verifyIdToken(idToken);
      verifiedUid = decoded.uid;
      verifiedEmail = decoded.email ? decoded.email.toLowerCase().trim() : verifiedEmail;
      verifiedPhone = decoded.phone_number || verifiedPhone;
    } else if (!verifiedUid && !verifiedEmail && !verifiedPhone) {
      return res.status(400).json({ error: 'Firebase user identity is required.' });
    }

    const queryParts = [];
    if (verifiedUid) queryParts.push({ firebaseUid: verifiedUid });
    if (verifiedEmail) queryParts.push({ email: verifiedEmail });
    if (verifiedPhone) queryParts.push({ phone: verifiedPhone });

    let user = await User.findOne({ $or: queryParts });
    if (user) {
      if (verifiedUid && !user.firebaseUid) user.firebaseUid = verifiedUid;
      if (avatar && !user.avatar) user.avatar = avatar;
      user.isVerified = true;
      user.lastLoginAt = new Date();
      user.lastActiveAt = new Date();
      user.loginCount = (user.loginCount || 0) + 1;
      await user.save();
    } else {
      const allowedProvider = ['google', 'facebook', 'phone'].includes(provider) ? provider : 'google';
      user = await User.create({
        name: name || (verifiedEmail ? verifiedEmail.split('@')[0] : 'Vayunotics User'),
        email: verifiedEmail,
        phone: verifiedPhone,
        firebaseUid: verifiedUid,
        avatar: avatar || '',
        role: 'user', // Always user; single admin can never be registered via OAuth/phone
        authProvider: allowedProvider,
        isVerified: true,
        lastLoginAt: new Date(),
        lastActiveAt: new Date(),
        loginCount: 1,
      });
    }

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Heartbeat to track currently active accounts watching the web */
router.post('/heartbeat', requireAuth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { lastActiveAt: new Date() });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Current User / Admin Self-Read */
router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
});

/* Current User / Admin Self-Update */
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { name, company, avatar, phone, email, password } = req.body || {};
    if (name !== undefined) req.user.name = String(name).trim();
    if (company !== undefined) req.user.company = String(company).trim();
    if (avatar !== undefined) req.user.avatar = String(avatar).trim();
    if (phone !== undefined) req.user.phone = phone ? String(phone).trim() : undefined;
    if (email !== undefined) req.user.email = email ? String(email).toLowerCase().trim() : undefined;
    if (password) req.user.password = password;

    await req.user.save();
    return res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* Current User Self-Delete (Single Admin cannot delete themselves) */
router.delete('/me', requireAuth, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ error: 'The single admin account cannot be deleted.' });
    }
    await User.findByIdAndDelete(req.user._id);
    return res.json({ ok: true, message: 'Account deleted.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
