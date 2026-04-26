import bcrypt from 'bcryptjs';
import { db } from '../_helpers/db';
import { UserAttributes } from './user.model';

export async function getAll() {
  return db.User.findAll();
}

export async function getById(id: number) {
  return await getUser(id);
}

export async function create(params: UserAttributes): Promise<void> {
  // Check if email is already taken
  if (await db.User.findOne({ where: { email: params.email } }))
    throw new Error(`Email '${params.email}' is already registered`);

  // Hash password
  const user = new db.User(params as any);
  user.passwordHash = await bcrypt.hash(params.passwordHash, 10);
  await user.save();
}

export async function update(
  id: number,
  params: Partial<UserAttributes>
): Promise<void> {
  const user = await getUser(id);

  // Hash password if it was changed
  if (params.passwordHash)
    params.passwordHash = await bcrypt.hash(params.passwordHash, 10);

  Object.assign(user, params);
  await user.save();
}

export async function _delete(id: number): Promise<void> {
  const user = await getUser(id);
  await user.destroy();
}

// Helper function
async function getUser(id: number) {
  const user = await db.User.findByPk(id);
  if (!user) throw new Error('User not found');
  return user;
}