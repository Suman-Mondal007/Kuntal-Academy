import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.mongoUri);
  console.log(
    `[${env.appName}] [DB] Connected to MongoDB database "${conn.connection.name}" at ${conn.connection.host}`
  );
  return conn;
}
