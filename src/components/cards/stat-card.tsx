import type { LucideIcon } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';

export function StatCard({ label, value, Icon, tone, onClick }: { label: string; value: number; Icon: LucideIcon; tone: string; onClick: () => void }) {
  return <Card className="p-0 transition-transform duration-200 hover:-translate-y-0.5 sm:p-0"><button onClick={onClick} className="flex h-full w-full flex-col items-center rounded-3xl px-1 py-3 text-center sm:py-5">
    <span className={`flex h-10 w-10 items-center justify-center rounded-full sm:h-12 sm:w-12 ${tone}`}><Icon size={21} /></span>
    <span className="mt-1.5 text-[12px] font-medium text-slate-700 sm:text-[14px]">{label}</span>
    <span className="text-[22px] font-bold leading-tight text-slate-900 sm:text-[28px]">{value}</span>
  </button></Card>;
}

/** Horizontal bars in one colour, each with its own label and value, longest = the largest value. */
export function BarList({ title, sub, rows }: { title: string; sub: string; rows: { label: string; value: number; text: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  return <Card><CardTitle>{title}</CardTitle><p className="mt-0.5 text-[13px] text-slate-500">{sub}</p>
    <ul className="mt-4 space-y-3.5">{rows.map((r) => <li key={r.label}>
      <p className="flex justify-between gap-3 text-[13px]"><span className="font-medium text-slate-700">{r.label}</span><span className="text-right text-slate-600">{r.text}</span></p>
      <div className="mt-1.5 h-2 rounded-r-[4px] bg-slate-100">{r.value > 0 && <div className="h-full min-w-1 rounded-r-[4px] bg-bar" style={{ width: `${(r.value / max) * 100}%` }} />}</div>
    </li>)}</ul>
  </Card>;
}
