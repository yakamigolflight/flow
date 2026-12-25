'use client';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { AiSwitch } from '@/components/cards/ai-switch';
import { PageHeading } from '@/components/layout/page-heading';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { ErrorNote, Field, Input } from '@/components/ui/input';
import { message, post } from '@/lib/client';
import { MIN_PASSWORD, type PublicUser, ROLE_LABEL } from '@/lib/flow';

export function SettingsView({ me, say }: { me: PublicUser; say: (msg: string) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try { await post('/api/auth/password', { current, next }); setCurrent(''); setNext(''); say('เปลี่ยนรหัสผ่านแล้ว'); }
    catch (err) { setError(message(err)); } finally { setBusy(false); }
  }
  return <>
    <PageHeading title="ตั้งค่า" sub="บัญชีของฉันและความปลอดภัย" />
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card><CardTitle>บัญชีของฉัน</CardTitle>
        <dl className="mt-4 space-y-2.5 text-[14px]">{[['ชื่อ', me.name], ['Username', me.username], ['บทบาท', ROLE_LABEL[me.role]]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-900">{v}</dd></div>)}</dl>
        <Button variant="danger" onClick={() => post('/api/auth/logout').then(() => window.location.reload(), (e) => say(message(e)))} className="mt-5 w-full"><LogOut size={16} />ออกจากระบบ</Button>
      </Card>
      <Card><CardTitle>เปลี่ยนรหัสผ่าน</CardTitle><p className="mt-0.5 text-[13px] text-slate-500">อุปกรณ์อื่นที่ล็อกอินค้างไว้จะออกจากระบบ</p>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Field label="รหัสผ่านปัจจุบัน"><Input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
          <Field label={`รหัสผ่านใหม่ (อย่างน้อย ${MIN_PASSWORD} ตัวอักษร)`}><Input type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} value={next} onChange={(e) => setNext(e.target.value)} /></Field>
          <ErrorNote>{error}</ErrorNote><Button disabled={busy} className="w-full">บันทึกรหัสผ่านใหม่</Button>
        </form>
      </Card>
      {me.role === 'admin' && <AiSwitch say={say} />}
    </div>
  </>;
}
