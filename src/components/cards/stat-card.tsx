import type { LucideIcon } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';

export function StatCard({ label, value, note, Icon, tone, onClick }: { label: string; value: string; note: string; Icon: LucideIcon; tone: string; onClick: () => void }) {
  return <Card className="p-0 transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-0"><button onClick={onClick} className="flex h-full w-full flex-col items-start rounded-3xl p-4 text-left sm:p-5">
    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={20} /></span>
    <span className="mt-3 block text-[13px] font-medium text-slate-500">{label}</span>
    <span className="mt-0.5 block text-[18px] font-bold leading-tight text-slate-900 [overflow-wrap:anywhere] sm:text-[24px]">{value}</span>
    <span className="mt-1 block text-[12px] text-slate-500">{note}</span>
  </button></Card>;
}

/** Horizontal bars in one colour, each with its own label and value, longest = the largest value. */
export function BarList({ title, sub, rows }: { title: string; sub: string; rows: { label: string; value: number; text: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  return <Card><CardTitle>{title}</CardTitle><p className="mt-0.5 text-[13px] text-slate-500">{sub}</p>
    <ul className="mt-4 space-y-3.5">{rows.map((r) => <li key={r.label}>
      <p className="flex justify-between gap-3 text-[13px]"><span className="font-medium text-slate-700">{r.label}</span><span className="text-right text-slate-600">{r.text}</span></p>
      <div className="mt-1.5 h-2 rounded-r-[4px] bg-slate-100">{r.value > 0 && <div className="h-full min-w-1 rounded-r-[4px] bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />}</div>
    </li>)}</ul>
  </Card>;
}
