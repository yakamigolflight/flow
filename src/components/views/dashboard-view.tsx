'use client';
import { CheckCircle2, Clock, Inbox, Plus, Undo2 } from 'lucide-react';
import { BarList, StatCard } from '@/components/cards/stat-card';
import { DocCard, type DocActions } from '@/components/cards/document-card';
import { PageHeading } from '@/components/layout/page-heading';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, Skeleton } from '@/components/ui/card';
import type { View } from '@/hooks/use-navigation';
import { type Doc, isDone, isPending, type Kind, KIND_LABEL, KINDS, money, ROLE_LABEL, type Status } from '@/lib/flow';

const sum = (list: Doc[]) => list.reduce((s, d) => s + d.amount, 0);
const STAGES: Status[] = ['รอ PE', 'รอจัดซื้อ', 'รอ บัญชี', 'รอ PM'];

export function DashboardView({ docs, queue, a, onGo, onCreate }: { docs: Doc[] | null; queue: Doc[]; a: DocActions; onGo: (v: View) => void; onCreate: (k: Kind) => void }) {
  const me = a.me, all = docs ?? [];
  const pending = all.filter((d) => isPending(d.status));
  const rejected = all.filter((d) => d.status === 'ตีกลับ');
  const month = new Date().toLocaleDateString('sv-SE').slice(0, 7);
  const done = all.filter((d) => isDone(d.status) && new Date(d.history.at(-1)?.at ?? d.updatedAt).toLocaleDateString('sv-SE').startsWith(month));
  const mineOnly = me.role === 'requester' ? 'ของฉัน' : 'ทั้งหมด';
  return <>
    <PageHeading title={`สวัสดี ${me.name}`} sub={`${ROLE_LABEL[me.role]} • ${new Date().toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`} />
    <div className="grid grid-cols-3 gap-2.5 sm:gap-4">{KINDS.map((k) => <Button key={k} onClick={() => onCreate(k)} className="h-auto min-h-16 flex-col gap-1 rounded-2xl px-1 text-[12px] sm:min-h-12 sm:flex-row sm:text-[14px]"><Plus size={18} />{KIND_LABEL[k]}</Button>)}</div>
    {!docs ? <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-40" />)}</div> : <>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="รอฉันดำเนินการ" value={`${queue.length} รายการ`} note={money(sum(queue))} Icon={Inbox} tone="bg-primary-light text-primary" onClick={() => onGo('approval')} />
        <StatCard label={`รออนุมัติ${mineOnly}`} value={`${pending.length} รายการ`} note={money(sum(pending))} Icon={Clock} tone="bg-warning/15 text-amber-700" onClick={() => onGo('approval')} />
        <StatCard label="ตีกลับ รอแก้ไข" value={`${rejected.length} รายการ`} note={money(sum(rejected))} Icon={Undo2} tone="bg-danger/12 text-red-700" onClick={() => onGo('approval')} />
        <StatCard label="อนุมัติ/จ่ายแล้วเดือนนี้" value={money(sum(done))} note={`${done.length} รายการ`} Icon={CheckCircle2} tone="bg-success/12 text-green-700" onClick={() => onGo('reports')} />
      </div>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex min-h-11 items-center justify-between"><CardTitle>{queue.length ? 'รอฉันดำเนินการ' : 'รายการล่าสุด'}</CardTitle>{all.length > 0 && <Button variant="ghost" onClick={() => onGo(queue.length ? 'approval' : 'reports')}>{queue.length ? 'ดูทั้งหมด' : 'ดูรายงาน'}</Button>}</div>
          <div className="grid items-start gap-3 sm:gap-4 xl:grid-cols-2 [&>*:only-child]:col-span-full">{(queue.length ? queue : all).slice(0, 4).map((d) => <DocCard key={d.id} d={d} a={a} />)}</div>
          {!all.length && <Card className="text-center text-[14px] text-slate-500">ยังไม่มีเอกสาร กดปุ่มด้านบนเพื่อสร้างรายการแรก</Card>}
        </section>
        <div className="space-y-4 lg:pt-14">
          <BarList title="งานค้างแต่ละขั้นตอน" sub="จำนวนเอกสารที่รออยู่" rows={STAGES.map((s) => { const l = pending.filter((d) => d.status === s); return { label: s, value: l.length, text: `${l.length} รายการ` }; })} />
          <BarList title="ยอดรออนุมัติตามประเภท" sub="รวมทุกขั้นตอน" rows={KINDS.map((k) => { const v = sum(pending.filter((d) => d.kind === k)); return { label: KIND_LABEL[k], value: v, text: money(v) }; })} />
        </div>
      </div>
    </>}
  </>;
}
