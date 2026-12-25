import { and, eq, sql } from 'drizzle-orm';
import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { getDb, schema } from '@/db';
import type { PublicUser } from '@/lib/flow';

export const USERS = 'bge_users';
const COOKIE = 'bgeflow_sid';
const MAX_AGE = 60 * 60 * 24 * 7;
export const MAX_LOGIN_FAILS = 5;
export const LOCK_MINUTES = 15;

/** Tail of the bcrypt hash: changing a password changes it, which ends every session issued before. */
const pwVersion = (hash: unknown) => String(hash || '').slice(-12);

export type SessionUser = PublicUser & { passwordHash: string };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET is not set (min 16 chars)');
  return new TextEncoder().encode(s);
}

export function publicUser(row: { id: string; value: Record<string, any> }): PublicUser {
  const v = row.value;
  return { id: row.id, username: v.username, name: v.name, role: v.role, active: !!v.active };
}

export async function startSession(userId: string, passwordHash: string) {
  const token = await new SignJWT({ pv: pwVersion(passwordHash) }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

/** Current user, re-read from the DB on every request so disabled users and role changes apply immediately. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const payload = await jwtVerify(token, secret()).then((r) => r.payload, () => null);
  if (!payload?.sub) return null;
  const [row] = await getDb().select().from(schema.records).where(and(eq(schema.records.id, payload.sub), eq(schema.records.collection, USERS))).limit(1);
  if (!row?.value.active || payload.pv !== pwVersion(row.value.password)) return null;
  return { ...publicUser(row), passwordHash: row.value.password };
}

export async function findUserByUsername(username: string) {
  const rows = await getDb().select().from(schema.records).where(and(eq(schema.records.collection, USERS), sql`lower(${schema.records.value}->>'username') = ${username.toLowerCase()}`)).limit(1);
  return rows[0] || null;
}
