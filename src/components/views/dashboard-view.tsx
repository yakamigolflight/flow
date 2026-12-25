'use client';
import { ArrowRight, Check, CircleCheck, ClipboardList, Clock, TriangleAlert, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { DayBars, StatusRing } from '@/components/cards/charts';
import { DocRow, type DocActions } from '@/components/cards/document-card';
import { BarList, StatCard } from '@/components/cards/stat-card';
import { PageHeading } from '@/components/layout/page-heading';
import { Card, CardTitle, Skeleton } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import type { View } from '@/hooks/use-navigation';
import { DAY, type Doc, isDone, isPending, KIND_LABEL, KINDS, money } from '@/lib/flow';

const TZ = 'Asia/Bangkok';
const dayOf = (t: number | string) => new Date(t).toLocaleDateString('sv-SE', { timeZone: TZ });
const PERIODS = [['all', 'ทั้งหมด'], ['today', 'วันนี้'], ['week', '7 วันล่าสุด'], ['month', 'เดือนนี้']] as const;
type Period = (typeof PERIODS)[number][0];

export function DashboardView({ docs, queue, a, onGo }: { docs: Doc[] | null; queue: Doc[]; a: DocActions; onGo: (v: View) => void }) {
  const [period, setPeriod] = useState<Period>('all');
  const all = docs ?? [], today = dayOf(Date.now());
  const from = { all: '', today, week: dayOf(Date.now() - 6 * DAY), month: today.slice(0, 8) + '01' }[period];
  const list = all.filter((d) => dayOf(d.createdAt) >= from);
  const done = list.filter((d) => isDone(d.status)).length, pending = list.filter((d) => isPending(d.status)), rejected = list.filter((d) => d.status === 'ตีกลับ').length;
  const days = Array.from({ length: 7 }, (_, i) => Date.now() - (6 - i) * DAY).map((t) => ({
    label: new Date(t).toLocaleDateString('th-TH', { timeZone: TZ, day: 'numeric', month: 'short' }), value: all.filter((d) => dayOf(d.createdAt) === dayOf(t)).length,
  }));
  const latest = (queue.length ? queue : all).slice(0, 5);
  return <>
    <PageHeading title={`สวัสดี, ${a.me.name}`} sub={a.me.role === 'requester' ? 'ภาพรวมงานของคุณ' : 'ภาพรวมงานทั้งหมด'}>
      <Select aria-label="ช่วงเวลา" value={period} onChange={(e) => setPeriod(e.target.value as Period)} className="glass w-auto shrink-0 rounded-full py-2 pl-4 text-[14px] font-medium">{PERIODS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</Select>
    </PageHeading>
    {!docs ? <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-56" /></div> : <div className="grid grid-cols-1 items-start gap-3 sm:gap-4 lg:grid-cols-2">
      <div className="grid grid-cols-4 gap-2 sm:gap-4 lg:col-span-2">
        <StatCard label="งานทั้งหมด" value={done + pending.length + rejected} Icon={ClipboardList} tone="bg-info/15 text-primary" onClick={() => onGo('reports')} />
        <StatCard label="เสร็จสิ้น" value={done} Icon={CircleCheck} tone="bg-success/15 text-green-700" onClick={() => onGo('reports')} />
        <StatCard label="รออนุมัติ" value={pending.length} Icon={Clock} tone="bg-warning/20 text-amber-700" onClick={() => onGo('approval')} />
        <StatCard label="ตีกลับ" value={rejected} Icon={TriangleAlert} tone="bg-danger/12 text-red-700" onClick={() => onGo('approval')} />
      </div>
      <StatusRing title="สถานะงานโดยรวม" parts={[{ label: 'เสร็จสิ้น', value: done, Icon: Check, tone: 'bg-success' }, { label: 'รออนุมัติ', value: pending.length, Icon: Clock, tone: 'bg-primary' }, { label: 'ตีกลับ', value: rejected, Icon: Undo2, tone: 'bg-danger' }]} />
      <DayBars title="เอกสารใหม่" sub="(7 วันล่าสุด)" days={days} unit="รายการ" />
      <Card className="px-4 pb-1 pt-4 sm:px-6 sm:pb-2 sm:pt-5">
        <div className="flex items-center justify-between gap-3"><CardTitle>{queue.length ? `รอฉันดำเนินการ (${queue.length})` : 'งานล่าสุด'}</CardTitle>{all.length > 0 && <button onClick={() => onGo(queue.length ? 'approval' : 'expense')} className="flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-accent hover:underline">ดูทั้งหมด<ArrowRight size={16} /></button>}</div>
        {latest.length ? <ul className="divide-y divide-slate-200">{latest.map((d) => <DocRow key={d.id} d={d} onOpen={a.open} />)}</ul> : <p className="py-6 text-center text-[14px] text-slate-500">ยังไม่มีเอกสาร เลือกประเภทจากเมนูด้านล่างแล้วกดสร้างใหม่</p>}
      </Card>
      <BarList title="ยอดรออนุมัติตามประเภท" sub="ตามช่วงเวลาที่เลือก" rows={KINDS.map((k) => { const v = pending.filter((d) => d.kind === k).reduce((s, d) => s + d.amount, 0); return { label: KIND_LABEL[k], value: v, text: money(v) }; })} />
    </div>}
  </>;
}
