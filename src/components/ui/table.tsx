import { cn } from '@/lib/utils';

/** Minimal table. Headers stick below the app header; pass scroll for tables that may be wider than a phone. */
export function Table({ className, scroll, ...props }: React.ComponentProps<'table'> & { scroll?: boolean }) {
  const table = <table className={cn('w-full border-separate border-spacing-0 text-left text-[14px]', className)} {...props} />;
  return scroll ? <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">{table}</div> : table;
}
export function Th({ className, ...props }: React.ComponentProps<'th'>) {
  return <th scope="col" className={cn('whitespace-nowrap border-b border-slate-200 px-3 py-3 text-[12px] font-semibold text-slate-500', className)} {...props} />;
}
export function Td({ className, ...props }: React.ComponentProps<'td'>) {
  return <td className={cn('border-b border-slate-100 px-3 py-3.5 align-middle', className)} {...props} />;
}
