'use client';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { DocCard, type DocActions, Steps } from '@/components/cards/document-card';
import { PageHeading } from '@/components/layout/page-heading';
import { StatusBadge, UrgencyBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, Skeleton } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, Td, Th } from '@/components/ui/table';
import { type Doc, isDone, isPending, type Kind, KIND_LABEL, money, vatOf } from '@/lib/flow';

const FILTERS = [['all', 'ทั้งหมด'], ['waiting', 'รออนุมัติ'], ['draft', 'ร่าง'], ['rejected', 'ตีกลับ'], ['done', 'อนุมัติ/จ่ายแล้ว']] as const;
type Filter = (typeof FILTERS)[number][0];
const matches = (d: Doc, f: Filter) => f === 'all' || (f === 'waiting' ? isPending(d.status) : f === 'draft' ? d.status === 'ร่าง' : f === 'rejected' ? d.status === 'ตีกลับ' : isDone(d.status));
const SUB: Record<Kind, string> = { expense: 'ค่าใช้จ่ายหน้างานติดตั้งโซล่าเซลล์', purchase: 'แผง อินเวอร์เตอร์ และอุปกรณ์โซล่าเซลล์', subcontract: 'ผู้รับเหมาติดตั้งโซล่าเซลล์ตามงวดงาน BOQ' };

export function DocumentsView({ kind, docs, a, onCreate }: { kind: Kind; docs: Doc[] | null; a: DocActions; onCreate: (k: Kind) => void }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = search.trim().toLowerCase();
  const list = (docs ?? []).filter((d) => d.kind === kind);
  const shown = list.filter((d) => matches(d, filter) && (!q || [d.docNo, d.title, d.project, d.creator, d.detail].join(' ').toLowerCase().includes(q)));
  const total = shown.reduce((s, d) => s + d.amount, 0);
  return <>
    <PageHeading title={KIND_LABEL[kind]} sub={SUB[kind]}><Button onClick={() => onCreate(kind)}><Plus size={18} />สร้างใหม่</Button></PageHeading>
    <div className="grid gap-3 lg:grid-cols-[minmax(260px,1fr)_auto] lg:items-center">
      <div className="relative"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><Input type="search" aria-label="ค้นหา" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาเลขเอกสาร / สถานที่ / ชื่อผู้ขอ" className="rounded-2xl pl-11" /></div>
      <div role="group" aria-label="กรองตามสถานะ" className="no-scrollbar flex gap-2 overflow-x-auto p-0.5">{FILTERS.map(([id, label]) => <button key={id} onClick={() => setFilter(id)} aria-pressed={filter === id} className={`min-h-11 shrink-0 rounded-full border px-4 text-[13px] font-semibold transition duration-200 active:scale-95 ${filter === id ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-primary/40'}`}>{label}</button>)}</div>
    </div>
    {docs && <p className="my-4 flex flex-wrap justify-between gap-x-4 text-[14px] text-slate-600"><span>{shown.length} รายการ</span><span>รวม <strong className="text-slate-900">{money(total)}</strong>{a.me.role === 'accounting' && ` • VAT 7% ${money(vatOf(total))} • สุทธิ ${money(total + vatOf(total))}`}</span></p>}
    {!docs && <div className="mt-4 grid gap-4 md:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>}
    {shown.length > 0 && <>
      <div className="grid items-start gap-3 md:grid-cols-2 md:gap-4 lg:hidden">{shown.map((d) => <DocCard key={d.id} d={d} a={a} />)}</div>
      <Card className="hidden px-3 py-0 sm:px-3 sm:py-0 lg:block"><Table>
        <thead><tr>{['เลขที่', 'รายการ', 'สถานที่โครงการ', 'ผู้ขอ', 'วันที่', 'สถานะ', 'ยอดเงิน'].map((h, i) => <Th key={h} className={`sticky top-[68px] z-10 bg-white first:rounded-tl-3xl last:rounded-tr-3xl ${i === 6 ? 'text-right' : ''}`}>{h}</Th>)}</tr></thead>
        <tbody>{shown.map((d) => <tr key={d.id} onClick={() => a.open(d)} className="cursor-pointer transition-colors duration-200 hover:bg-blue-50 [&:last-child>td]:border-0">
          <Td><button onClick={(e) => { e.stopPropagation(); a.open(d); }} className="whitespace-nowrap font-semibold text-primary-dark">{d.docNo}</button></Td>
          <Td className="font-medium text-slate-900 [overflow-wrap:anywhere]">{d.title}</Td><Td>{d.project || '—'}</Td><Td className="whitespace-nowrap">{d.creator}</Td><Td className="whitespace-nowrap">{d.date}</Td>
          <Td><span className="flex flex-wrap gap-1.5"><StatusBadge status={d.status} /><UrgencyBadge u={d.urgency} /></span></Td><Td className="whitespace-nowrap text-right font-semibold text-slate-900">{money(d.amount)}</Td>
        </tr>)}</tbody>
      </Table></Card>
    </>}
    {docs && !shown.length && <Card className="text-center text-[14px] text-slate-500">{list.length ? 'ไม่พบรายการที่ตรงกับการค้นหา' : 'ยังไม่มีรายการ กดสร้างใหม่เพื่อเริ่ม'}</Card>}
    <Card className="mt-6"><CardTitle className="mb-4">ขั้นตอนการอนุมัติ</CardTitle><Steps kind={kind} /></Card>
  </>;
}

export function ApprovalView({ docs, queue, a }: { docs: Doc[] | null; queue: Doc[]; a: DocActions }) {
  const inQueue = new Set(queue.map((d) => d.id));
  const others = (docs ?? []).filter((d) => isPending(d.status) && !inQueue.has(d.id));
  const section = (title: string, list: Doc[], empty: string) => <section className="mb-8">
    <CardTitle className="mb-3">{title} <span className="text-[14px] font-medium text-slate-500">{list.length} รายการ • {money(list.reduce((s, d) => s + d.amount, 0))}</span></CardTitle>
    <div className="grid items-start gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">{list.map((d) => <DocCard key={d.id} d={d} a={a} />)}</div>
    {!list.length && <Card className="text-center text-[14px] text-slate-500">{empty}</Card>}
  </section>;
  return <>
    <PageHeading title="รออนุมัติ" sub={a.me.role === 'requester' ? 'เอกสารที่ถูกตีกลับ และเอกสารที่กำลังรออนุมัติ' : 'เอกสารในขั้นตอนของคุณ และเอกสารที่อยู่ขั้นตอนอื่น'} />
    {!docs ? <Skeleton className="h-44" /> : <>{section('รอฉันดำเนินการ', queue, 'ไม่มีงานที่รอคุณ')}{section('อยู่ขั้นตอนอื่น', others, 'ไม่มีเอกสารที่กำลังรออนุมัติ')}</>}
  </>;
}
