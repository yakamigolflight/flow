'use client';
import { useState } from 'react';
import { PageHeading } from '@/components/layout/page-heading';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, Skeleton } from '@/components/ui/card';
import { ErrorNote, Textarea } from '@/components/ui/input';
import { api, message } from '@/lib/client';
import { type Master, MASTER_LABEL, type MasterKey } from '@/lib/flow';

function ListCard({ name, items, onSaved }: { name: MasterKey; items: string[]; onSaved: (m: Master) => void }) {
  const [text, setText] = useState(items.join('\n'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setError('');
    try { const m = await api<Master>('master.save', { list: name, items: text.split('\n') }); setText(m[name].join('\n')); onSaved(m); }
    catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  return <Card className="space-y-3"><CardTitle id={name}>{MASTER_LABEL[name]}</CardTitle>
    <Textarea aria-labelledby={name} rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="หนึ่งบรรทัดต่อหนึ่งรายการ" />
    <ErrorNote>{error}</ErrorNote><Button variant="secondary" disabled={busy || text === items.join('\n')} onClick={save} className="w-full">บันทึก{MASTER_LABEL[name]}</Button></Card>;
}
export function MasterView({ master, onSaved }: { master: Master | null; onSaved: (m: Master) => void }) {
  return <>
    <PageHeading title="ข้อมูลหลัก" sub="ตัวเลือกที่ขึ้นให้เลือกในฟอร์ม พิมพ์หนึ่งบรรทัดต่อหนึ่งรายการ" />
    <div className="grid gap-4 md:grid-cols-2">{!master ? <Skeleton className="h-72" /> : (Object.keys(MASTER_LABEL) as MasterKey[]).map((k) => <ListCard key={k} name={k} items={master[k]} onSaved={onSaved} />)}</div>
  </>;
}
