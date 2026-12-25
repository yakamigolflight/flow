import { Card, CardTitle } from '@/components/ui/card';

/** Share finished as a ring, with the numbers behind it in a list beside it. */
export function StatusRing({ title, parts }: { title: string; parts: { label: string; value: number; Icon: React.ElementType; tone: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0), share = total ? parts[0].value / total : 0;
  const percent = `${(share * 100).toLocaleString('th-TH', { maximumFractionDigits: 1 })}%`;
  return <Card className="p-4 sm:p-6"><CardTitle>{title}</CardTitle>
    <div className="mt-3 flex items-center gap-4 sm:gap-10">
      <div className="relative aspect-square w-[44%] max-w-48 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden><circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" className="stroke-primary/12" />
          {share > 0 && <circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" strokeLinecap={share < 1 ? 'round' : 'butt'} pathLength="100" strokeDasharray={`${share * 100} 100`} className="stroke-primary" />}</svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center"><strong className="text-[22px] leading-tight text-slate-900 sm:text-[28px]">{percent}</strong><span className="text-[13px] text-slate-700">{parts[0].label}</span></p>
      </div>
      <dl className="min-w-0 flex-1 text-[14px]">
        {parts.map(({ label, value, Icon, tone }) => <div key={label} className="flex items-center gap-2 border-b border-slate-200 py-2"><span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${tone}`}><Icon size={12} strokeWidth={3} aria-hidden /></span><dt className="min-w-0 flex-1 text-slate-700">{label}</dt><dd className="font-semibold text-slate-900">{value}</dd></div>)}
        <div className="flex justify-between pl-7 pt-2 font-bold text-slate-900"><dt>รวม</dt><dd>{total}</dd></div>
      </dl>
    </div>
  </Card>;
}

/** Upright bars for a short run of days. Every day also has its number for screen readers and on hover. */
export function DayBars({ title, sub, days, unit }: { title: string; sub: string; days: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(...days.map((d) => d.value));
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => s * 4 >= max) ?? Math.ceil(max / 4), top = step * 4;
  return <Card className="p-4 sm:p-6"><CardTitle>{title} <span className="font-normal">{sub}</span></CardTitle>
    <div className="mt-5 flex gap-2 text-[12px] text-slate-600">
      <div aria-hidden className="flex h-32 w-6 shrink-0 flex-col justify-between text-right">{[4, 3, 2, 1, 0].map((i) => <span key={i} className="leading-none first:-mt-1.5 last:-mb-1.5">{i * step}</span>)}</div>
      <div className="min-w-0 flex-1">
        <div className="relative h-32"><div aria-hidden className="absolute inset-0 flex flex-col justify-between">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-px bg-slate-200" />)}</div>
          <ul className="relative grid h-full grid-cols-7 gap-2 px-1 sm:gap-5">{days.map((d) => <li key={d.label} title={`${d.label}: ${d.value} ${unit}`} className="flex h-full items-end justify-center">
            <span className="sr-only">{d.label} {d.value} {unit}</span><span aria-hidden className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-[#8fbaff] to-[#4b8bf7]" style={{ height: `${(d.value / top) * 100}%` }} /></li>)}</ul></div>
        <div aria-hidden className="mt-2 grid grid-cols-7 gap-1 px-1 text-center text-[11px] sm:text-[12px]">{days.map((d) => <span key={d.label} className="whitespace-nowrap">{d.label}</span>)}</div>
      </div>
    </div>
  </Card>;
}
