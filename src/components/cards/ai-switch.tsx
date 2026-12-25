'use client';
import { useEffect, useState } from 'react';
import { Card, CardTitle } from '@/components/ui/card';
import { ErrorNote } from '@/components/ui/input';
import { api, message } from '@/lib/client';
import type { Settings } from '@/lib/settings';

/** Admin only: turns receipt reading on or off for everyone. */
export function AiSwitch({ say }: { say: (msg: string) => void }) {
  const [s, setS] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Settings>('settings.get').then(setS, (e) => setError(message(e))); }, []);
  async function toggle() {
    if (!s) return;
    setBusy(true); setError('');
    try { const saved = await api<Settings>('settings.save', { ai: !s.ai }); setS(saved); say(saved.ai ? 'เปิด AI อ่านใบเสร็จแล้ว' : 'ปิด AI อ่านใบเสร็จแล้ว'); }
    catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  return <Card className="space-y-3">
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0"><CardTitle id="ai-switch">AI อ่านใบเสร็จ</CardTitle><p className="mt-0.5 text-[13px] text-slate-600">{!s ? 'กำลังโหลด…' : s.ai ? 'เปิดอยู่ ใช้ได้ทุกคน' : 'ปิดอยู่ ทุกคนกรอกใบเสร็จเอง'}</p></div>
      <button type="button" role="switch" aria-checked={!!s?.ai} aria-labelledby="ai-switch" disabled={!s || busy} onClick={toggle} className="flex min-h-11 shrink-0 items-center disabled:opacity-50">
        <span className={`flex h-8 w-14 items-center rounded-full p-1 transition-colors duration-150 ${s?.ai ? 'bg-accent' : 'bg-slate-500'}`}><span className={`h-6 w-6 rounded-full bg-white shadow transition-transform duration-150 ${s?.ai ? 'translate-x-6' : ''}`} /></span>
      </button>
    </div>
    {s?.ai && !s.aiKey && <p className="text-[13px] text-amber-800">ยังไม่ได้ตั้ง OPENAI_API_KEY ในเซิร์ฟเวอร์ AI จึงยังไม่ทำงาน</p>}
    <ErrorNote>{error}</ErrorNote>
  </Card>;
}
