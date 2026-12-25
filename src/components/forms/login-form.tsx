'use client';
import { useState } from 'react';
import { message, post } from '@/lib/client';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { ErrorNote, Field, Input } from '@/components/ui/input';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try { await post('/api/auth/login', { username, password }); window.location.reload(); }
    catch (err) { setError(message(err)); setBusy(false); }
  }
  return <main className="flex min-h-dvh items-center justify-center px-4 py-8">
    <form onSubmit={submit} className="glass-panel w-full max-w-[420px] space-y-4 rounded-3xl p-6">
      <div className="flex flex-col items-center gap-3 text-center"><Logo className="h-32 w-28 rounded-3xl p-3" /><div><h1 className="text-[24px] font-bold leading-tight text-slate-900">BGEFlow</h1><p className="text-[13px] text-slate-500">ระบบเบิกจ่ายและอนุมัติ งานติดตั้งโซล่าเซลล์</p></div></div>
      <Field label="Username"><Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required /></Field>
      <Field label="รหัสผ่าน"><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
      <ErrorNote>{error}</ErrorNote>
      <Button disabled={busy} className="w-full">{busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}</Button>
    </form>
  </main>;
}
