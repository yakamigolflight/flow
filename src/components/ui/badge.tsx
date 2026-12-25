import type { Status } from '@/lib/flow';
import { cn } from '@/lib/utils';

export function Badge({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-600', className)} {...props} />;
}

const DONE = ['bg-success/12 text-green-800', 'bg-success'], WAIT = ['bg-info/12 text-blue-700', 'bg-info'];
const STATUS: Record<Status, string[]> = {
  'จ่ายแล้ว': DONE, 'อนุมัติแล้ว': DONE, 'รอ PE': WAIT, 'รอจัดซื้อ': WAIT, 'รอ PM': WAIT,
  'รอ บัญชี': ['bg-warning/15 text-amber-800', 'bg-warning'], 'ตีกลับ': ['bg-danger/12 text-red-800', 'bg-danger'], 'ร่าง': ['', 'bg-slate-400'],
};
export function StatusBadge({ status }: { status: Status }) {
  const [badge, dot] = STATUS[status];
  return <Badge className={badge}><span className={cn('h-1.5 w-1.5 rounded-full', dot)} />{status}</Badge>;
}
export function UrgencyBadge({ u }: { u?: string }) {
  return !u || u === 'ปกติ' ? null : <Badge className={u === 'ด่วนมาก' ? 'bg-danger/12 text-red-800' : 'bg-warning/15 text-amber-800'}>{u}</Badge>;
}
