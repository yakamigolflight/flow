import { cn } from '@/lib/utils';

export function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('rounded-3xl border border-slate-100 bg-card p-5 shadow-card sm:p-6', className)} {...props} />;
}
export function CardTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return <h2 className={cn('text-[17px] font-semibold text-slate-900', className)} {...props} />;
}
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-3xl bg-slate-200/70', className)} />;
}
