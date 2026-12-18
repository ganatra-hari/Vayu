import { Router } from 'express';
import { User } from '../models/User.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);

/* Single Admin Profile Read */
router.get('/admin/profile', async (req, res) => {
  return res.json({ admin: req.user.toSafeJSON() });
});

/* Single Admin Profile Update */
router.put('/admin/profile', async (req, res) => {
  try {
    const { name, email, phone, company, password } = req.body || {};
    if (name !== undefined) req.user.name = String(name).trim();
    if (email !== undefined) req.user.email = String(email).toLowerCase().trim();
    if (phone !== undefined) req.user.phone = phone ? String(phone).trim() : undefined;
    if (company !== undefined) req.user.company = String(company).trim();
    if (password) req.user.password = password;

    await req.user.save();
    return res.json({ admin: req.user.toSafeJSON() });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* Activity: Currently watching accounts & login history */
router.get('/activity', async (_req, res) => {
  try {
    const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000);
    const activeNow = await User.find({ lastActiveAt: { $gte: twoMinAgo } })
      .sort({ lastActiveAt: -1 })
      .select('name email phone role authProvider lastActiveAt lastLoginAt loginCount')
      .lean();
    const recentLogins = await User.find({ lastLoginAt: { $ne: null } })
      .sort({ lastLoginAt: -1 })
      .limit(30)
      .select('name email phone role authProvider lastActiveAt lastLoginAt loginCount')
      .lean();
    return res.json({ activeNow, recentLogins });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* List all users (passwords masked as bcrypt encryption status) */
router.get('/', async (_req, res) => {
  try {
    const rawUsers = await User.find().sort({ createdAt: -1 }).select('-otpCodeHash -otpExpiresAt').lean();
    const users = rawUsers.map((u) => {
      const hasPassword = Boolean(u.password);
      const passwordEncryption = hasPassword ? `${u.password.slice(0, 10)}•••• (bcrypt)` : 'OAuth / OTP only';
      const { password: _pw, ...safe } = u;
      return { ...safe, hasPassword, passwordEncryption };
    });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Create user (Admin only; cannot create another admin) */
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, password, company, isVerified, role } = req.body || {};
    if (role && role !== 'user') {
      return res.status(403).json({ error: 'Only one admin account is allowed.' });
    }
    if (!name || (!email && !phone)) {
      return res.status(400).json({ error: 'Name and email or phone are required.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email ? email.toLowerCase().trim() : undefined,
      phone: phone ? phone.trim() : undefined,
      password: password || undefined,
      company: company || '',
      role: 'user',
      authProvider: 'local',
      isVerified: Boolean(isVerified),
    });

    return res.status(201).json({ user: user.toSafeJSON() });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* Update user (Admin only; cannot promote to admin) */
router.put('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { name, email, phone, company, isVerified, password, role } = req.body || {};
    if (role && role !== user.role) {
      return res.status(403).json({ error: 'Role cannot be changed to admin. Only one admin is allowed.' });
    }

    if (name !== undefined) user.name = String(name).trim();
    if (email !== undefined) user.email = email ? String(email).toLowerCase().trim() : undefined;
    if (phone !== undefined) user.phone = phone ? String(phone).trim() : undefined;
    if (company !== undefined) user.company = String(company).trim();
    if (isVerified !== undefined) user.isVerified = Boolean(isVerified);
    if (password) user.password = password;

    await user.save();
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* Delete user (Admin only; single admin cannot be deleted) */
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'The single admin account cannot be deleted.' });
    }

    await User.findByIdAndDelete(user._id);
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
