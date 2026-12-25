'use client';
import { useState } from 'react';
import { BarList } from '@/components/cards/stat-card';
import { PageHeading } from '@/components/layout/page-heading';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, Skeleton } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { Table, Td, Th } from '@/components/ui/table';
import { categoryTotals, type Doc, isDone, isPending, KIND_LABEL, KINDS, money } from '@/lib/flow';

export function ReportsView({ docs }: { docs: Doc[] | null }) {
  const [month, setMonth] = useState(() => new Date().toLocaleDateString('sv-SE').slice(0, 7));
  const list = (docs ?? []).filter((d) => (isPending(d.status) || isDone(d.status)) && d.date.startsWith(month));
  const row = (label: string, l: Doc[]) => { const p = l.filter((d) => isPending(d.status)), f = l.filter((d) => isDone(d.status)); const s = (x: Doc[]) => x.reduce((t, d) => t + d.amount, 0); return { label, count: l.length, pending: s(p), done: s(f), total: s(l) }; };
  const projects = [...Map.groupBy(list, (d) => d.project || 'ไม่ระบุสถานที่')].map(([p, l]) => row(p, l)).sort((x, y) => y.total - x.total);
  const categories = categoryTotals(list.flatMap((d) => d.expenseRows ?? []) as any[]);
  const table = (title: string, first: string, rows: ReturnType<typeof row>[]) => <Card className="min-w-0"><CardTitle className="mb-2">{title}</CardTitle>
    <Table scroll><thead><tr><Th className="pl-0">{first}</Th>{['จำนวน', 'รออนุมัติ', 'อนุมัติ/จ่ายแล้ว', 'รวม'].map((h) => <Th key={h} className="text-right last:pr-0">{h}</Th>)}</tr></thead>
      <tbody>{[...rows, row('รวมทั้งหมด', list)].map((r, i) => <tr key={r.label + i} className={i === rows.length ? 'font-bold text-slate-900 [&>td]:border-0' : ''}><Td className="min-w-32 pl-0 font-medium text-slate-900">{r.label}</Td><Td className="text-right">{r.count}</Td>{[r.pending, r.done, r.total].map((v, j) => <Td key={j} className="whitespace-nowrap text-right last:pr-0">{money(v)}</Td>)}</tr>)}</tbody></Table></Card>;
  return <>
    <PageHeading title="รายงาน" sub="สรุปยอดตามวันที่ในเอกสาร ไม่รวมร่างและรายการตีกลับ" />
    <div className="mb-4 flex items-end gap-2"><div className="w-52"><Field label="เดือน"><Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field></div><Button variant="secondary" disabled={!month} onClick={() => setMonth('')} className="min-h-[50px]">ทุกเดือน</Button></div>
    {!docs ? <Skeleton className="h-64" /> : !list.length ? <Card className="text-center text-[14px] text-slate-500">ไม่มีเอกสารในช่วงที่เลือก</Card>
      : <div className="grid items-start gap-4">{table('ตามประเภทเอกสาร', 'ประเภท', KINDS.map((k) => row(KIND_LABEL[k], list.filter((d) => d.kind === k))))}{table('ตามสถานที่โครงการ', 'สถานที่โครงการ', projects)}
        {categories.length > 0 && <BarList title="ใบเสร็จตามหมวดหมู่" sub="จากเอกสารเบิกค่าใช้จ่าย" rows={categories.map((c) => ({ label: c.label, value: c.total, text: `${c.count} รายการ • ${money(c.total)}` }))} />}</div>}
  </>;
}
