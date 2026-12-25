import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { getSessionUser, startSession } from '@/lib/auth';
import { MIN_PASSWORD } from '@/lib/flow';

export async function POST(req: Request) {
  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
  const { current, next } = await req.json().catch(() => ({}));
  if (typeof current !== 'string' || typeof next !== 'string') return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 });
  if (next.length < MIN_PASSWORD || next.length > 72) return NextResponse.json({ error: `รหัสผ่านใหม่ต้องมี ${MIN_PASSWORD}-72 ตัวอักษร` }, { status: 400 });
  if (!(await bcrypt.compare(current, me.passwordHash))) return NextResponse.json({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, { status: 400 });
  const hash = await bcrypt.hash(next, 10);
  await getDb().update(schema.records).set({ value: sql`jsonb_set(${schema.records.value}, '{password}', to_jsonb(${hash}::text))`, updatedAt: new Date() }).where(eq(schema.records.id, me.id));
  await startSession(me.id, hash); // sessions on other devices end; this one continues
  return NextResponse.json({ data: { ok: true } });
}
