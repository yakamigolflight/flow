import bcrypt from 'bcryptjs';
import { del } from '@vercel/blob';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import { findUserByUsername, getSessionUser, publicUser, type SessionUser, USERS } from '@/lib/auth';
import { canApprove, canDelete, canEdit, COLLECTION, DEFAULT_MASTER, docInput, type HistoryEntry, KINDS, masterInput, nextStatus, num, photosOf, PREFIX, summarize, userInput } from '@/lib/flow';
import { getSettings, saveSettings } from '@/lib/settings';

const r = schema.records;
type Args = Record<string, any>;
type Row = typeof r.$inferSelect;
const DOC_COLLECTIONS = KINDS.map((k) => COLLECTION[k]);

class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
const forbid = () => new HttpError(403, 'ไม่มีสิทธิ์ดำเนินการนี้');
const conflict = () => new HttpError(409, 'รายการนี้ถูกแก้ไขไปแล้ว ระบบโหลดข้อมูลล่าสุดให้ กรุณาตรวจสอบอีกครั้ง');

function parse<T extends z.ZodType>(s: T, v: unknown): z.output<T> {
  const res = s.safeParse(v);
  if (!res.success) throw new HttpError(400, res.error.issues[0]?.message || 'ข้อมูลไม่ถูกต้อง');
  return res.data;
}

const toDoc = (x: Row) => ({ ...x.value, id: x.id, createdAt: x.createdAt.toISOString(), updatedAt: x.updatedAt.toISOString() });
const entry = (user: SessionUser, action: HistoryEntry['action'], note?: string): HistoryEntry => ({ at: new Date().toISOString(), by: user.name, role: user.role, action, ...(note ? { note } : {}) });

async function audit(user: SessionUser, action: string, target: string, detail: Args = {}) {
  await getDb().insert(r).values({ collection: 'bge_audit', value: { at: new Date().toISOString(), userId: user.id, userName: user.name, action, target, ...detail } });
}

/** Documents in the trash do not exist for any action except restoring them. */
const inTrash = sql`${r.value}->>'deletedAt' is not null`, notInTrash = sql`${r.value}->>'deletedAt' is null`;

async function loadDoc(args: Args, where = notInTrash): Promise<Row> {
  const id = parse(z.uuid('ไม่พบรายการ'), args.id);
  const [row] = await getDb().select().from(r).where(and(eq(r.id, id), inArray(r.collection, DOC_COLLECTIONS), where)).limit(1);
  if (!row) throw new HttpError(404, 'ไม่พบรายการ');
  // The user acts on the version they see; if it has changed since, make them look again.
  if (args.expected_updated_at !== row.updatedAt.toISOString()) throw conflict();
  return row;
}
// Postgres keeps microseconds, a JS Date only milliseconds.
const unchanged = (row: Row) => and(eq(r.id, row.id), sql`date_trunc('milliseconds', ${r.updatedAt}) = ${row.updatedAt.toISOString()}::timestamptz`);
async function update(row: Row, value: Args) {
  const [saved] = await getDb().update(r).set({ value, updatedAt: new Date() }).where(unchanged(row)).returning();
  if (!saved) throw conflict();
  return toDoc(saved);
}

/** Next running number (EXP-001). A single UPDATE, so two users never get the same one. */
async function nextDocNo(prefix: string) {
  const db = getDb();
  const key = `counter-${prefix}`;
  await db.insert(r).values({ collection: 'bge_counters', value: { n: 0 }, idempotencyKey: key }).onConflictDoNothing();
  const res = await db.execute(sql`update records set value = jsonb_set(value, '{n}', to_jsonb((value->>'n')::int + 1)), updated_at = now() where idempotency_key = ${key} returning (value->>'n')::int as n`);
  return `${prefix}-${String((res.rows[0] as Args).n).padStart(3, '0')}`;
}

async function removePhotos(paths: string[]) {
  if (!paths.length) return;
  try { await del(paths); } catch (e) { console.error('blob delete failed', e); } // a leftover file must not fail the save
}

async function saveDoc(user: SessionUser, args: Args) {
  const input = parse(docInput, args.value);
  const { error, ...summary } = summarize(input);
  if (error) throw new HttpError(400, error);
  if (photosOf(input).some((p) => !p.startsWith(`photos/${user.id}/`))) throw new HttpError(400, 'รูปแนบไม่ถูกต้อง');
  const submit = args.submit === true;
  const history = submit ? [entry(user, 'ส่งอนุมัติ')] : [];

  if (args.id) {
    const row = await loadDoc(args);
    if (!canEdit(user, row.value as any)) throw forbid();
    if (row.value.kind !== input.kind) throw new HttpError(400, 'เปลี่ยนประเภทเอกสารไม่ได้');
    const doc = await update(row, {
      ...row.value, ...input, ...summary, history: [...row.value.history, ...history],
      ...(submit ? { status: 'รอ PE', rejectReason: '' } : {}),
    });
    const kept = new Set(photosOf(input));
    await removePhotos(photosOf(row.value).filter((p) => !kept.has(p)));
    return doc;
  }

  const db = getDb();
  const collection = COLLECTION[input.kind];
  const key = `${user.id}:${parse(z.uuid(), args.idempotency_key)}`;
  const replay = async () => (await db.select().from(r).where(and(eq(r.idempotencyKey, key), eq(r.collection, collection))).limit(1))[0];
  const existing = await replay(); // a retried request returns the first document instead of making a second
  if (existing) return toDoc(existing);
  const value = {
    ...input, ...summary, docNo: await nextDocNo(PREFIX[input.kind]), status: submit ? 'รอ PE' : 'ร่าง',
    creatorId: user.id, creator: user.name, creatorRole: user.role, rejectReason: '', history,
  };
  const [row] = await db.insert(r).values({ collection, value, idempotencyKey: key }).onConflictDoNothing().returning();
  return toDoc(row || (await replay()));
}

async function approve(user: SessionUser, args: Args) {
  const row = await loadDoc(args);
  const next = nextStatus(row.value as any);
  if (!next || !canApprove(user, row.value as any)) throw forbid();
  const extra: Args = {};
  if (row.value.status === 'รอจัดซื้อ') {
    extra.vendor = String(args.vendor ?? row.value.vendor ?? '').trim().slice(0, 200);
    extra.quote = num(args.quote ?? row.value.quote);
    if (!extra.vendor || !extra.quote) throw new HttpError(400, 'กรุณาใส่ร้านค้าและราคาใบเสนอราคาก่อนอนุมัติ');
  }
  return update(row, { ...row.value, ...extra, status: next, history: [...row.value.history, entry(user, 'อนุมัติ')] });
}

async function reject(user: SessionUser, args: Args) {
  const reason = parse(z.string().trim().min(1, 'กรุณาระบุเหตุผล').max(500, 'เหตุผลยาวเกิน 500 ตัวอักษร'), args.reason);
  const row = await loadDoc(args);
  if (!canApprove(user, row.value as any)) throw forbid();
  return update(row, { ...row.value, status: 'ตีกลับ', rejectReason: reason, history: [...row.value.history, entry(user, 'ตีกลับ', reason)] });
}

async function removeDoc(user: SessionUser, args: Args) {
  const row = await loadDoc(args);
  if (!canDelete(user, row.value as any)) throw forbid();
  if (user.role === 'admin') {
    await update(row, { ...row.value, deletedAt: new Date().toISOString(), deletedBy: user.name });
    await audit(user, 'ย้ายเอกสารไปถังขยะ', row.value.docNo, { documentId: row.id });
    return { ok: true };
  }
  const gone = await getDb().delete(r).where(unchanged(row)).returning({ id: r.id });
  if (!gone.length) throw conflict();
  await audit(user, 'ลบเอกสาร', row.value.docNo, { document: row.value });
  await removePhotos(photosOf(row.value));
  return { ok: true };
}

async function restoreDoc(user: SessionUser, args: Args) {
  const row = await loadDoc(args, inTrash);
  const { deletedAt: _at, deletedBy: _by, ...value } = row.value;
  const doc = await update(row, value);
  await audit(user, 'กู้คืนเอกสาร', row.value.docNo, { documentId: row.id });
  return doc;
}

async function saveUser(me: SessionUser, args: Args) {
  const { password, ...input } = parse(userInput, args.value);
  const db = getDb();
  const id = args.id ? parse(z.uuid('ไม่พบผู้ใช้'), args.id) : null;
  const same = await findUserByUsername(input.username);
  if (same && same.id !== id) throw new HttpError(400, 'Username นี้มีอยู่แล้ว');
  if (!id) {
    if (!password) throw new HttpError(400, 'กรุณาตั้งรหัสผ่าน');
    const [row] = await db.insert(r).values({ collection: USERS, value: { ...input, password: await bcrypt.hash(password, 10) }, idempotencyKey: `user-${input.username.toLowerCase()}` }).onConflictDoNothing().returning();
    if (!row) throw new HttpError(400, 'Username นี้มีอยู่แล้ว');
    await audit(me, 'เพิ่มผู้ใช้', input.username, { role: input.role });
    return publicUser(row);
  }
  if (id === me.id && (input.role !== 'admin' || !input.active)) throw new HttpError(400, 'ปิดหรือลดสิทธิ์บัญชีของตัวเองไม่ได้');
  const [current] = await db.select().from(r).where(and(eq(r.id, id), eq(r.collection, USERS))).limit(1);
  if (!current) throw new HttpError(404, 'ไม่พบผู้ใช้');
  if (input.username.toLowerCase() !== String(current.value.username).toLowerCase()) throw new HttpError(400, 'เปลี่ยน Username ไม่ได้');
  // A new password also clears a login lockout.
  const reset = password ? { password: await bcrypt.hash(password, 10), loginFails: 0, lockedUntil: null } : {};
  const [row] = await db.update(r).set({ value: { ...current.value, ...input, ...reset }, updatedAt: new Date() }).where(eq(r.id, id)).returning();
  await audit(me, 'แก้ไขผู้ใช้', input.username, { role: input.role, active: input.active, passwordReset: !!password });
  return publicUser(row);
}

async function getMaster() {
  const db = getDb(), project = sql<string>`${r.value}->>'project'`;
  const [[row], used] = await Promise.all([
    db.select().from(r).where(eq(r.idempotencyKey, 'master')).limit(1),
    // Names only, from everyone's documents: a requester cannot open those documents, but should reuse the same project name.
    db.select({ project }).from(r).where(and(inArray(r.collection, DOC_COLLECTIONS), notInTrash, sql`${r.value}->>'status' <> 'ร่าง'`, sql`${r.value}->>'project' <> ''`))
      .groupBy(sql`1`).orderBy(sql`max(${r.createdAt}) desc`).limit(500),
  ]);
  return { ...DEFAULT_MASTER, ...row?.value, usedProjects: used.map((x) => x.project) };
}
async function saveMaster(user: SessionUser, args: Args) {
  const { list, items } = parse(masterInput, args);
  // Only this list is written, so two admins editing different lists don't undo each other.
  await getDb().insert(r).values({ collection: 'bge_master', value: { [list]: items }, idempotencyKey: 'master' })
    .onConflictDoUpdate({ target: r.idempotencyKey, set: { value: sql`${r.value} || ${JSON.stringify({ [list]: items })}::jsonb`, updatedAt: new Date() } });
  await audit(user, 'แก้ไขข้อมูลหลัก', list);
  return getMaster();
}

async function run(user: SessionUser, action: string, args: Args) {
  switch (action) {
    case 'docs.list': {
      const own = user.role === 'requester' ? sql`${r.value}->>'creatorId' = ${user.id}` : undefined;
      const rows = await getDb().select().from(r).where(and(inArray(r.collection, DOC_COLLECTIONS), notInTrash, own)).orderBy(desc(r.createdAt));
      return { docs: rows.map(toDoc) };
    }
    case 'docs.save': return saveDoc(user, args);
    case 'docs.approve': return approve(user, args);
    case 'docs.reject': return reject(user, args);
    case 'docs.delete': return removeDoc(user, args);
    case 'docs.trash': case 'docs.restore': {
      if (user.role !== 'admin') throw forbid();
      if (action === 'docs.restore') return restoreDoc(user, args);
      const rows = await getDb().select().from(r).where(and(inArray(r.collection, DOC_COLLECTIONS), inTrash)).orderBy(desc(r.updatedAt));
      return { docs: rows.map(toDoc) };
    }
    case 'master.get': return getMaster();
    case 'master.save': if (user.role !== 'admin') throw forbid(); return saveMaster(user, args);
    case 'settings.get': case 'settings.save': {
      if (user.role !== 'admin') throw forbid();
      if (action === 'settings.get') return getSettings();
      const value = parse(z.object({ ai: z.boolean() }), args);
      const saved = await saveSettings(value);
      await audit(user, value.ai ? 'เปิด AI อ่านใบเสร็จ' : 'ปิด AI อ่านใบเสร็จ', 'settings');
      return saved;
    }
    case 'users.list': case 'users.save': {
      if (user.role !== 'admin') throw forbid();
      if (action === 'users.save') return saveUser(user, args);
      return { users: (await getDb().select().from(r).where(eq(r.collection, USERS)).orderBy(asc(r.createdAt))).map(publicUser) };
    }
    default: throw new HttpError(400, 'unknown action');
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    const body = await req.json().catch(() => null);
    const args = body?.args && typeof body.args === 'object' ? body.args : {};
    return NextResponse.json({ data: await run(user, String(body?.action), args) });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('actions failed', e);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์' }, { status: 500 });
  }
}
