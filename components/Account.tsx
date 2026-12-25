'use client';
import { useEffect, useState } from 'react';
import { api, message, post } from '@/lib/client';
import { MIN_PASSWORD, type PublicUser, type Role, ROLE_LABEL, ROLES } from '@/lib/flow';
import { btnPrimary, btnSecondary, ErrorNote, Field, inputCls, Sheet } from './ui';

export function PasswordSheet({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try { await post('/api/auth/password', { current, next }); onDone('เปลี่ยนรหัสผ่านแล้ว'); onClose(); }
    catch (err) { setError(message(err)); setBusy(false); }
  }
  return <Sheet title="เปลี่ยนรหัสผ่าน" sub="อุปกรณ์อื่นที่ล็อกอินค้างไว้จะออกจากระบบ" onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <Field label="รหัสผ่านปัจจุบัน"><input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} /></Field>
      <Field label={`รหัสผ่านใหม่ (อย่างน้อย ${MIN_PASSWORD} ตัวอักษร)`}><input type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} /></Field>
      <ErrorNote>{error}</ErrorNote>
      <button disabled={busy} className={btnPrimary + ' w-full'}>บันทึกรหัสผ่านใหม่</button>
    </form>
  </Sheet>;
}

type Draft = { id?: string; username: string; name: string; role: Role; active: boolean; password: string };

export function UsersSheet({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [users, setUsers] = useState<PublicUser[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api<{ users: PublicUser[] }>('users.list').then((d) => setUsers(d.users), (e) => setError(message(e)));
  useEffect(() => { load(); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setError('');
    try {
      const { id, ...value } = draft;
      await api('users.save', { id, value });
      await load(); setDraft(null); onDone('บันทึกผู้ใช้แล้ว');
    } catch (err) { setError(message(err)); } finally { setBusy(false); }
  }
  if (draft) return <Sheet title={draft.id ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้'} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <Field label="Username"><input required disabled={!!draft.id} autoCapitalize="none" value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} className={inputCls + ' disabled:bg-slate-100'} /></Field>
      <Field label="ชื่อที่แสดง"><input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></Field>
      <Field label="บทบาท"><select value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as Role })} className={inputCls}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
      <Field label={draft.id ? 'ตั้งรหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)' : `รหัสผ่าน (อย่างน้อย ${MIN_PASSWORD} ตัวอักษร)`}><input type="password" autoComplete="new-password" required={!draft.id} minLength={MIN_PASSWORD} value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} className={inputCls} /></Field>
      <label className="flex min-h-11 items-center gap-3 text-[14px] text-slate-700"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} className="h-5 w-5 accent-blue-600" />เปิดใช้งานบัญชี</label>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => { setDraft(null); setError(''); }} className={btnSecondary}>ย้อนกลับ</button><button disabled={busy} className={btnPrimary}>บันทึกผู้ใช้</button></div>
    </form>
  </Sheet>;
  return <Sheet title="จัดการผู้ใช้" onClose={onClose}>
    <ErrorNote>{error}</ErrorNote>
    {!users && !error && <p className="py-6 text-center text-[14px] text-slate-500">กำลังโหลดข้อมูล…</p>}
    <ul className="divide-y divide-slate-100">{users?.map((u) => <li key={u.id} className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0"><p className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{u.name}</p><p className="text-[13px] text-slate-500">{u.username} • {ROLE_LABEL[u.role]}{!u.active && ' • ปิดใช้งาน'}</p></div>
      <button onClick={() => setDraft({ ...u, password: '' })} className={btnSecondary}>แก้ไข</button>
    </li>)}</ul>
    <button onClick={() => setDraft({ username: '', name: '', role: 'requester', active: true, password: '' })} className={btnPrimary + ' mt-4 w-full'}>เพิ่มผู้ใช้</button>
  </Sheet>;
}
