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
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    if (isProd) {
      console.error('❌ Production MongoDB connection failed:', error.message);
      throw new Error(`Unable to connect to production MongoDB: ${error.message}`, { cause: error });
    }

    console.warn(`⚠️  Local MongoDB Connection Notice: ${error.message}`);
    console.log('🔄 Starting In-Memory MongoDB Fallback Server...');

    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create({
        binary: { version: process.env.MONGOMS_VERSION || '8.2.6' },
        instance: { launchTimeout: 30000 },
      });
      const memUri = mongod.getUri();

      const conn = await mongoose.connect(memUri);
      console.log(`✅ In-Memory MongoDB Connected successfully at: ${memUri}`);

      try {
        const seedDB = require('../seeders/seed');
        console.log('🌱 Auto-seeding in-memory database with test data...');
        await seedDB();
      } catch (seedErr) {
        console.warn('⚠️  Auto-seeding notice:', seedErr.message);
      }

      return conn;
    } catch (memErr) {
      console.error('❌ In-Memory MongoDB Fallback failed:', memErr.message);
      console.warn('💡 Tip: Make sure MongoDB is running locally (e.g., net start MongoDB / mongod) OR set MONGODB_URI in server/.env to a cloud database URI (e.g. MongoDB Atlas).');
      throw new Error('Unable to connect to MongoDB or start the in-memory fallback.', { cause: memErr });
    }
  }
};

module.exports = connectDB;
