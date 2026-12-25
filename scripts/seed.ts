import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import { drizzle } from 'drizzle-orm/neon-http';
import { randomBytes } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { records } from '../src/db/schema';
import type { Role } from '../src/lib/flow';

// Creates one user per role, skipping any that already exist. Random passwords go to seed-users.local.txt (git-ignored).
const db = drizzle(neon(process.env.DATABASE_URL!));
const USERS: [username: string, name: string, role: Role][] = [
  ['admin', 'ผู้ดูแลระบบ', 'admin'], ['golf', 'คุณกอล์ฟ', 'requester'], ['pee', 'คุณพี', 'pe'],
  ['bew', 'คุณบิว', 'procurement'], ['nan', 'คุณแนน', 'accounting'], ['em', 'คุณเอ็ม', 'pm'],
];
for (const [username, name, role] of USERS) {
  const password = randomBytes(9).toString('base64url');
  const added = await db.insert(records).values({ collection: 'bge_users', value: { username, name, role, active: true, password: await bcrypt.hash(password, 10) }, idempotencyKey: `user-${username}` }).onConflictDoNothing().returning({ id: records.id });
  if (added.length) appendFileSync('seed-users.local.txt', `${username}\t${password}\t${role}\n`);
  console.log(username, added.length ? 'created' : 'already exists');
}
