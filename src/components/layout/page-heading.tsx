export function PageHeading({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="mb-5 flex items-center justify-between gap-3"><div className="min-w-0"><h1 className="text-[26px] font-bold leading-tight text-slate-900 sm:text-[30px]">{title}</h1>{sub && <p className="mt-1 text-[14px] text-slate-700">{sub}</p>}</div>{children}</div>;
}
