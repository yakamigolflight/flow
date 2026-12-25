'use client';
import { BarChart3, ClipboardCheck, Database, Images, Settings, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { canOpen, type View, VIEWS } from '@/hooks/use-navigation';
import type { Role } from '@/lib/flow';

const ITEMS = [['approval', ClipboardCheck], ['files', Images], ['master', Database], ['reports', BarChart3], ['users', Users], ['settings', Settings]] as const;
export const MORE_VIEWS: View[] = ITEMS.map(([v]) => v);

/** Rendered beside the bar, not inside it: a glass panel nested in another glass panel cannot blur the page behind. */
export function MoreMenu({ role, view, onPick }: { role: Role; view: View; onPick: (v: View) => void }) {
  return <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-[720px] justify-end px-3">
    <motion.div id="more-menu" initial={{ opacity: 0, scale: 0.92, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92, y: 8 }} transition={{ duration: 0.25 }}
      className="glass-panel pointer-events-auto w-60 origin-bottom-right rounded-3xl p-2">
      {ITEMS.filter(([v]) => canOpen(role, v)).map(([v, Icon], i) => <motion.button key={v} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + 0.04 * i, duration: 0.2 }} whileTap={{ scale: 0.95 }} onClick={() => onPick(v)}
        aria-current={view === v ? 'page' : undefined} className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-[14px] font-medium transition-colors duration-200 hover:bg-primary-light ${view === v ? 'bg-primary-light text-primary-dark' : 'text-slate-700'}`}><Icon size={19} className="text-primary" />{VIEWS[v]}</motion.button>)}
    </motion.div>
  </div>;
}
