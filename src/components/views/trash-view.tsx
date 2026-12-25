'use client';
import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeading } from '@/components/layout/page-heading';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, Skeleton } from '@/components/ui/card';
import { ErrorNote } from '@/components/ui/input';
import { api, message } from '@/lib/client';
import { type Doc, money } from '@/lib/flow';

/** Documents an admin deleted. They count nowhere until they are restored. */
export function TrashView({ onRestored }: { onRestored: (msg: string) => void }) {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const load = () => api<{ docs: Doc[] }>('docs.trash').then((d) => setDocs(d.docs), (e) => setError(message(e)));
  useEffect(() => { load(); }, []);
  async function restore(d: Doc) {
    setBusy(d.id); setError('');
    try { await api('docs.restore', { id: d.id, expected_updated_at: d.updatedAt }); onRestored(`กู้คืน ${d.docNo} แล้ว`); }
    catch (e) { setError(message(e)); }
    await load(); setBusy('');
  }
  return <>
    <PageHeading title="ถังขยะ" sub="รายการที่ผู้ดูแลระบบลบ ไม่แสดงและไม่นับยอดในหน้าอื่น" />
    <div className="mb-3 empty:hidden"><ErrorNote>{error}</ErrorNote></div>
    {!docs ? !error && <Skeleton className="h-40" /> : !docs.length ? <Card className="text-center text-[14px] text-slate-500">ไม่มีรายการในถังขยะ</Card>
      : <ul className="grid gap-3 md:grid-cols-2">{docs.map((d) => <li key={d.id}><Card className="flex h-full items-center justify-between gap-3">
        <div className="min-w-0"><p className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{d.docNo} {d.title}</p><p className="my-1 text-[13px] text-slate-600">{money(d.amount)} • {d.creator}</p><StatusBadge status={d.status} />
          <p className="mt-1.5 text-[12px] text-slate-500">ลบโดย {d.deletedBy} • {new Date(d.deletedAt!).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}</p></div>
        <Button variant="secondary" disabled={!!busy} onClick={() => restore(d)} aria-label={`กู้คืน ${d.docNo}`}><RotateCcw size={15} />กู้คืน</Button>
      </Card></li>)}</ul>}
  </>;
}
