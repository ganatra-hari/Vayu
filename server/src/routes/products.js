import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { isAtlasConnected } from '../config/db.js';
import { Product } from '../models/Product.js';
import { SEED_PRODUCTS } from '../data/seedProducts.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');
const router = Router();

router.get('/', async (_req, res) => {
  try {
    if (isAtlasConnected()) {
      let products = await Product.find().sort({ num: 1 }).lean();
      if (products.length === 0) {
        await Product.insertMany(SEED_PRODUCTS);
        products = await Product.find().sort({ num: 1 }).lean();
      }
      return res.json({ source: 'mongodb-atlas', products });
    }
    return res.json({ source: 'local-seed', products: SEED_PRODUCTS });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    if (isAtlasConnected()) {
      const product = await Product.findOne({ slug }).lean();
      if (!product) return res.status(404).json({ error: 'Product not found' });
      return res.json({ source: 'mongodb-atlas', product });
    }
    const product = SEED_PRODUCTS.find((p) => p.slug === slug);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.json({ source: 'local-seed', product });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Upload Product Image from PC (Admin only) */
router.post('/upload', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { filename = 'product.png', dataUrl = '' } = req.body || {};
    const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i.exec(dataUrl);
    if (!match) {
      return res.status(400).json({ error: 'Please select a valid image file (PNG, JPG, WEBP, or GIF).' });
    }

    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const base = path.basename(filename, path.extname(filename)).replace(/[^a-z0-9_-]/gi, '-').slice(0, 40) || 'product';
    const outName = `${Date.now()}-${base}.${ext}`;
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, outName), Buffer.from(match[2], 'base64'));

    return res.status(201).json({ url: `/uploads/${outName}` });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* Create Product (Admin only) */
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!isAtlasConnected()) {
      return res.status(503).json({ error: 'MongoDB Atlas is not connected.' });
    }
    const body = req.body || {};
    if (!body.slug || !body.name || !body.num || !body.badge || !body.sub || !body.description) {
      return res.status(400).json({ error: 'slug, num, badge, name, sub, and description are required.' });
    }
    const product = await Product.create(body);
    return res.status(201).json({ product });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* Update Product (Admin only) */
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!isAtlasConnected()) {
      return res.status(503).json({ error: 'MongoDB Atlas is not connected.' });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    return res.json({ product });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

/* Delete Product (Admin only) */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!isAtlasConnected()) {
      return res.status(503).json({ error: 'MongoDB Atlas is not connected.' });
    }
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found.' });
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/seed', requireAuth, requireAdmin, async (_req, res) => {
  try {
    if (!isAtlasConnected()) {
      return res.status(503).json({ error: 'MongoDB Atlas is not connected. Set MONGODB_URI in server/.env.' });
    }
    const allowedSlugs = SEED_PRODUCTS.map((p) => p.slug);
    await Product.deleteMany({ slug: { $nin: allowedSlugs } });
    for (const item of SEED_PRODUCTS) {
      await Product.findOneAndUpdate({ slug: item.slug }, item, { upsert: true, new: true });
    }
    return res.json({ ok: true, count: SEED_PRODUCTS.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
