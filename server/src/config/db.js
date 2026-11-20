import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connects to MONGO_URI. If it is empty, starts a built-in in-memory MongoDB
 * so the project runs without any setup (data is lost when the server stops).
 * Returns true when the in-memory database is used.
 */
export async function connectDB(uri = env.mongoUri) {
  let target = uri;
  let inMemory = false;

  if (!target) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    target = memoryServer.getUri('stylehub');
    inMemory = true;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(target);
  return inMemory;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
