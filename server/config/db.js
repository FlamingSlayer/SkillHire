const mongoose = require('mongoose');

const connectDB = async () => {
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && !process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required when NODE_ENV=production.');
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hiring-platform';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isProd ? 5000 : 2000,
    });
    console.log(`[db] MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    if (isProd) {
      console.error('[db] Production MongoDB connection failed:', error.message);
      throw new Error(`Unable to connect to production MongoDB: ${error.message}`, { cause: error });
    }

    console.warn(`[db] Local MongoDB unavailable: ${error.message}`);
    console.log('[db] Starting in-memory MongoDB fallback...');

    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create({
        binary: { version: process.env.MONGOMS_VERSION || '8.2.6' },
        instance: { launchTimeout: 30000 },
      });
      const memUri = mongod.getUri();

      const conn = await mongoose.connect(memUri);
      console.log(`[db] In-memory MongoDB connected at: ${memUri}`);

      try {
        const seedDB = require('../seeders/seed');
        console.log('[db] Auto-seeding in-memory database...');
        await seedDB();
      } catch (seedErr) {
        console.warn('[db] Auto-seeding notice:', seedErr.message);
      }

      return conn;
    } catch (memErr) {
      console.error('[db] In-memory MongoDB fallback failed:', memErr.message);
      console.warn('[db] Start MongoDB locally (net start MongoDB / mongod) or set MONGODB_URI in server/.env.');
      throw new Error('Unable to connect to MongoDB or start the in-memory fallback.', { cause: memErr });
    }
  }
};

module.exports = connectDB;
