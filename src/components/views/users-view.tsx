'use client';
import { useEffect, useState } from 'react';
import { api, message } from '@/lib/client';
import { MIN_PASSWORD, type PublicUser, type Role, ROLE_LABEL, ROLES } from '@/lib/flow';
import { PageHeading } from '@/components/layout/page-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, Skeleton } from '@/components/ui/card';
import { Sheet } from '@/components/ui/dialog';
import { ErrorNote, Field, Input, Select } from '@/components/ui/input';
import { AnimatePresence } from 'motion/react';

type Draft = { id?: string; username: string; name: string; role: Role; active: boolean; password: string };

export function UsersView({ say }: { say: (msg: string) => void }) {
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
      await load(); setDraft(null); say('บันทึกผู้ใช้แล้ว');
    } catch (err) { setError(message(err)); } finally { setBusy(false); }
  }
  const close = () => { setDraft(null); setError(''); };
  const form = draft && <Sheet key="user" keepOpen title={draft.id ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้'} onClose={close}>
    <form onSubmit={submit} className="space-y-4">
      <Field label="Username"><Input required disabled={!!draft.id} autoCapitalize="none" value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} /></Field>
      <Field label="ชื่อที่แสดง"><Input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
      <Field label="บทบาท"><Select value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as Role })}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select></Field>
      <Field label={draft.id ? 'ตั้งรหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)' : `รหัสผ่าน (อย่างน้อย ${MIN_PASSWORD} ตัวอักษร)`}><Input type="password" autoComplete="new-password" required={!draft.id} minLength={MIN_PASSWORD} value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} /></Field>
      <label className="flex min-h-11 items-center gap-3 text-[14px] text-slate-700"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} className="h-5 w-5 accent-blue-600" />เปิดใช้งานบัญชี</label>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-2"><Button type="button" onClick={close} variant="secondary">ยกเลิก</Button><Button disabled={busy}>บันทึกผู้ใช้</Button></div>
    </form>
  </Sheet>;
  return <>
    <PageHeading title="จัดการผู้ใช้" sub="กำหนดบทบาทและเปิดปิดบัญชี"><Button onClick={() => setDraft({ username: '', name: '', role: 'requester', active: true, password: '' })}>เพิ่มผู้ใช้</Button></PageHeading>
    {!draft && <ErrorNote>{error}</ErrorNote>}
    {!users && !error && <Skeleton className="h-72" />}
    {users && <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{users.map((u) => <li key={u.id}><Card className="flex h-full items-center justify-between gap-3">
      <div className="min-w-0"><p className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{u.name}</p><p className="mb-2 text-[13px] text-slate-500">{u.username}</p><Badge className="bg-primary-light text-primary-dark">{ROLE_LABEL[u.role]}</Badge>{!u.active && <Badge className="ml-1.5">ปิดใช้งาน</Badge>}</div>
      <Button variant="secondary" aria-label={`แก้ไข ${u.name}`} onClick={() => setDraft({ ...u, password: '' })}>แก้ไข</Button>
    </Card></li>)}</ul>}
    <AnimatePresence>{form}</AnimatePresence>
  </>;
}
