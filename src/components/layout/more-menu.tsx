'use client';
import { BarChart3, Bell, ChevronRight, Database, Images, Settings, Trash2, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import { canOpen, type View, VIEWS } from '@/hooks/use-navigation';
import type { Role } from '@/lib/flow';

const ITEMS = [['approval', Bell], ['files', Images], ['master', Database], ['reports', BarChart3], ['users', Users], ['trash', Trash2], ['settings', Settings]] as const;
export const MORE_VIEWS: View[] = ITEMS.map(([v]) => v);

/** Bottom sheet behind the bar, which stays usable. The page is blurred once, while nothing scrolls. */
export function MoreMenu({ role, view, todo, onPick, onClose }: { role: Role; view: View; todo: number; onPick: (v: View) => void; onClose: () => void }) {
  return <>
    <motion.div aria-hidden onClick={onClose} className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
    <motion.div id="more-menu" role="dialog" aria-label="เมนูเพิ่มเติม" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[85dvh] max-w-[720px] overflow-y-auto overscroll-contain rounded-t-[2rem] bg-gradient-to-b from-panel to-[#e3eeff] px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_32px_rgb(31_75_150/0.16)]">
      <span aria-hidden className="mx-auto block h-1.5 w-14 rounded-full bg-slate-300" />
      <div className="mb-3 mt-2 flex items-center justify-between pl-2"><h2 className="text-[20px] font-bold text-slate-900">เมนูเพิ่มเติม</h2>
        <button autoFocus onClick={onClose} aria-label="ปิด" className="glass flex h-11 w-11 items-center justify-center rounded-full text-slate-900 transition-transform duration-150 active:scale-95"><X size={20} /></button></div>
      <div className="space-y-1.5">{ITEMS.filter(([v]) => canOpen(role, v)).map(([v, Icon]) => <button key={v} onClick={() => onPick(v)} aria-current={view === v ? 'page' : undefined}
        className={`glass flex min-h-14 w-full items-center gap-4 rounded-2xl px-5 text-left text-[15px] font-medium transition-transform duration-150 active:scale-[0.98] ${view === v ? 'text-accent' : 'text-slate-900'}`}>
        <Icon size={21} className="shrink-0" /><span className="flex-1">{VIEWS[v]}</span>{v === 'approval' && todo > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1.5 text-[12px] font-bold text-white">{todo}</span>}<ChevronRight size={18} className="text-slate-500" />
      </button>)}</div>
    </motion.div>
  </>;
}
