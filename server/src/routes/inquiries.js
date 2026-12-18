import { Router } from 'express';
import { isAtlasConnected } from '../config/db.js';
import { Inquiry } from '../models/Inquiry.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
const memoryInquiries = [];

router.post('/', async (req, res) => {
  try {
    const { name, email, company, phone, productSlug, quantity, message } = req.body || {};
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }

    if (isAtlasConnected()) {
      const doc = await Inquiry.create({
        name,
        email,
        company,
        phone,
        productSlug: productSlug || 'fc',
        quantity: Number(quantity) || 1,
        message,
      });
      return res.status(201).json({ source: 'mongodb-atlas', inquiry: doc });
    }

    const fallback = {
      _id: `local-${Date.now()}`,
      name,
      email,
      company: company || '',
      phone: phone || '',
      productSlug: productSlug || 'fc',
      quantity: Number(quantity) || 1,
      message: message || '',
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    memoryInquiries.unshift(fallback);
    return res.status(201).json({ source: 'local-memory', inquiry: fallback });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  try {
    if (isAtlasConnected()) {
      const inquiries = await Inquiry.find().sort({ createdAt: -1 }).limit(50).lean();
      return res.json({ source: 'mongodb-atlas', inquiries });
    }
    return res.json({ source: 'local-memory', inquiries: memoryInquiries });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!isAtlasConnected()) {
      return res.status(503).json({ error: 'MongoDB Atlas is not connected.' });
    }
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { status: req.body?.status || 'reviewed' },
      { new: true }
    );
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found.' });
    return res.json({ inquiry });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!isAtlasConnected()) {
      return res.status(503).json({ error: 'MongoDB Atlas is not connected.' });
    }
    const deleted = await Inquiry.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Inquiry not found.' });
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
