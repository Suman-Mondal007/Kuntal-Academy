import bcrypt from 'bcryptjs';
import { Teacher } from '../models/Teacher.js';
import { env } from '../config/env.js';

/**
 * Seeds the default teacher account on startup if no teacher exists yet.
 */
export async function seedDefaultTeacher() {
  const existingCount = await Teacher.countDocuments();
  if (existingCount > 0) {
    return;
  }

  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(env.teacherDefault.password, salt);

  await Teacher.create({
    username: env.teacherDefault.username,
    passwordHash,
    isDefaultPassword: true,
  });

  console.log(`[Seed] Default teacher account created (username: "${env.teacherDefault.username}").`);
}
