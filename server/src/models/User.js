import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, sparse: true, unique: true },
    phone: { type: String, trim: true, sparse: true, unique: true },
    password: { type: String, required: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'facebook', 'phone'],
      default: 'local',
    },
    firebaseUid: { type: String, sparse: true, unique: true },
    avatar: { type: String, default: '' },
    company: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
    lastActiveAt: { type: Date },
    loginCount: { type: Number, default: 0 },
    otpCodeHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password || !enteredPassword) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre('save', async function () {
  if (this.role === 'admin') {
    const existingAdmin = await mongoose.models.User.findOne({
      role: 'admin',
      _id: { $ne: this._id },
    }).lean();
    if (existingAdmin) {
      throw new Error('Only one admin account is allowed.');
    }
  }

  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
});

userSchema.statics.ensureSingleAdmin = async function () {
  const email = (process.env.ADMIN_EMAIL || 'ganatrahari100@gmail.com').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const name = process.env.ADMIN_NAME || 'Hari Ganatra (Admin)';

  const targetUser = await this.findOne({ email });
  if (targetUser) {
    await this.deleteMany({ role: 'admin', _id: { $ne: targetUser._id } });
    if (targetUser.role !== 'admin') {
      targetUser.role = 'admin';
      targetUser.isVerified = true;
      await targetUser.save();
    }
    return targetUser;
  }

  const existing = await this.findOne({ role: 'admin' });
  if (existing) {
    if (existing.email === 'admin@vayunotics.com') {
      existing.email = email;
      existing.name = name;
      await existing.save();
    }
    return existing;
  }

  return this.create({
    name,
    email,
    password,
    role: 'admin',
    authProvider: 'local',
    isVerified: true,
    company: 'Vayunotics Technologies Pvt. Ltd.',
  });
};

userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otpCodeHash;
  delete obj.otpExpiresAt;
  return obj;
};

export const User = mongoose.model('User', userSchema);
