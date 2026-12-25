import { cn } from '@/lib/utils';

const base = 'w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-[16px] text-slate-900 outline-none transition duration-150 placeholder:text-slate-400 focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:bg-slate-100';

export function Input({ className, ...props }: React.ComponentProps<'input'>) { return <input className={cn(base, className)} {...props} />; }
export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) { return <textarea className={cn(base, className)} {...props} />; }
export function Select({ className, ...props }: React.ComponentProps<'select'>) { return <select className={cn(base, className)} {...props} />; }

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>{children}</label>;
}
export function ErrorNote({ children }: { children: React.ReactNode }) {
  return children ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{children}</p> : null;
}
