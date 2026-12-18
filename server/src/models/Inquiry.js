import mongoose from 'mongoose';

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    company: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    productSlug: { type: String, default: 'fc' },
    quantity: { type: Number, min: 1, default: 1 },
    message: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['new', 'reviewed', 'quoted'],
      default: 'new',
    },
  },
  { timestamps: true }
);

export const Inquiry = mongoose.model('Inquiry', inquirySchema);
