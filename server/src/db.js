import fs from 'node:fs';
import mongoose from 'mongoose';
import { config } from './config.js';

let embedded = null;

/**
 * Connects to MONGODB_URI when set. Otherwise starts an embedded MongoDB whose
 * data lives on disk (server/data/mongo), so local runs keep their data.
 */
export async function connectDb({ uri, inMemory = false } = {}) {
  let target = uri || config.mongoUri;
  if (!target) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const instance = inMemory ? {} : { dbPath: config.embeddedDbPath, storageEngine: 'wiredTiger' };
    if (instance.dbPath) fs.mkdirSync(instance.dbPath, { recursive: true });
    embedded = await MongoMemoryServer.create({ instance });
    target = embedded.getUri('mindora');
    if (!inMemory) console.log(`[db] embedded MongoDB, data in ${config.embeddedDbPath}`);
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(target);
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
  if (embedded) {
    await embedded.stop();
    embedded = null;
  }
}
