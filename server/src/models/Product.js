import mongoose from 'mongoose';

const specSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false }
);

const pricingSchema = new mongoose.Schema(
  {
    tier: { type: String, required: true },
    priceInr: { type: Number, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    num: { type: String, required: true },
    badge: { type: String, required: true },
    name: { type: String, required: true },
    sub: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    gallery: [{ type: String }],
    model3dUrl: { type: String, default: '' },
    mtlUrl: { type: String, default: '' },
    specs: [specSchema],
    pricing: [pricingSchema],
    chips: [{ type: String }],
    featured: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Product = mongoose.model('Product', productSchema);
