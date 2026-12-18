import mongoose from 'mongoose';

let atlasConnected = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes('<username>')) {
    console.warn('[DB] MONGODB_URI not configured yet — running with in-memory product catalog (add your MongoDB Atlas SRV URI in server/.env).');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    atlasConnected = true;
    console.log(`[DB] Connected to MongoDB Atlas (${mongoose.connection.host})`);
    return true;
  } catch (err) {
    console.error('[DB] MongoDB Atlas connection failed:', err.message);
    return false;
  }
}

export function isAtlasConnected() {
  return atlasConnected && mongoose.connection.readyState === 1;
}
