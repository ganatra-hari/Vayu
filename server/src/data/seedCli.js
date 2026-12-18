import 'dotenv/config';
import { connectDB } from '../config/db.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { SEED_PRODUCTS } from './seedProducts.js';

const ok = await connectDB();
if (!ok) {
  console.error('Set MONGODB_URI in server/.env before running seed.');
  process.exit(1);
}

const allowedSlugs = SEED_PRODUCTS.map((p) => p.slug);
const removed = await Product.deleteMany({ slug: { $nin: allowedSlugs } });
if (removed.deletedCount > 0) {
  console.log(`Removed ${removed.deletedCount} extra product(s) from MongoDB Atlas.`);
}

for (const item of SEED_PRODUCTS) {
  await Product.findOneAndUpdate({ slug: item.slug }, item, {
    upsert: true,
    new: true,
  });
}

const adminUser = await User.ensureSingleAdmin();
console.log(`Seeded ${SEED_PRODUCTS.length} products and verified single admin (${adminUser.email}).`);
process.exit(0);
