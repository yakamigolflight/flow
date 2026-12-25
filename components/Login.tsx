'use client';
import { useState } from 'react';
import { message, post } from '@/lib/client';
import { btnPrimary, cardCls, ErrorNote, Field, inputCls, Logo } from './ui';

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
    <form onSubmit={submit} className={`w-full max-w-[420px] space-y-4 ${cardCls}`}>
      <div className="flex items-center gap-3"><Logo /><div><h1 className="text-[24px] font-bold leading-tight">BGEFlow</h1><p className="text-[13px] text-slate-500">ระบบเบิกจ่ายและอนุมัติ งานติดตั้งโซล่าเซลล์</p></div></div>
      <Field label="Username"><input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required className={inputCls} /></Field>
      <Field label="รหัสผ่าน"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className={inputCls} /></Field>
      <ErrorNote>{error}</ErrorNote>
      <button disabled={busy} className={btnPrimary + ' w-full'}>{busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}</button>
    </form>
  </main>;
}
