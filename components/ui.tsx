'use client';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { Status } from '@/lib/flow';

export const inputCls = 'w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-[16px] text-slate-900 placeholder:text-slate-400';
const btn = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[14px] font-semibold transition active:scale-95 disabled:opacity-50 ';
export const btnPrimary = btn + 'bg-blue-600 text-white hover:bg-blue-700';
export const btnSecondary = btn + 'border border-blue-600/30 bg-white text-blue-700 hover:bg-blue-50';
export const btnDanger = btn + 'border border-red-200 bg-white text-red-600 hover:bg-red-50';
export const cardCls = 'rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]';

export function Logo() {
  return <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-[15px] font-extrabold text-white">BGE</div>;
}

const STATUS_CLS: Record<Status, string> = {
  'จ่ายแล้ว': 'bg-green-100 text-green-800', 'อนุมัติแล้ว': 'bg-green-100 text-green-800', 'ร่าง': 'bg-slate-100 text-slate-600', 'ตีกลับ': 'bg-red-100 text-red-800',
  'รอ บัญชี': 'bg-orange-100 text-orange-800', 'รอ PE': 'bg-blue-100 text-blue-700', 'รอจัดซื้อ': 'bg-blue-100 text-blue-700', 'รอ PM': 'bg-blue-100 text-blue-700',
};
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${STATUS_CLS[status]}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}
export function UrgencyBadge({ u }: { u?: string }) {
  if (!u || u === 'ปกติ') return null;
  return <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${u === 'ด่วนมาก' ? 'bg-red-100 text-red-800' : 'bg-orange-100 text-orange-800'}`}>{u}</span>;
}
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>{children}</label>;
}
export function ErrorNote({ children }: { children: React.ReactNode }) {
  return children ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{children}</p> : null;
}

/** Modal panel: closes on Escape and on the X. The page behind it is made inert by FlowApp. */
export function Sheet({ title, sub, onClose, children }: { title: string; sub?: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; before?.focus(); };
  }, []);
  return <motion.div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
    <div className="flex min-h-full items-end justify-center pt-12 sm:items-center sm:p-6">
      <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} initial={{ y: 32 }} animate={{ y: 0 }} exit={{ y: 32 }} transition={{ duration: 0.25 }}
        className="w-full max-w-[600px] rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl outline-none sm:rounded-3xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0"><h2 className="text-[20px] font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{title}</h2>{sub && <div className="mt-1 text-[13px] text-slate-500 [overflow-wrap:anywhere]">{sub}</div>}</div>
          <button onClick={onClose} aria-label="ปิด" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700"><X size={18} /></button>
        </div>
        {children}
      </motion.div>
    </div>
  </motion.div>;
}
