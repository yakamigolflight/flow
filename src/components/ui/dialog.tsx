'use client';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { motion } from 'motion/react';

/** Glass modal. Radix handles focus, Escape and screen readers. With keepOpen, a stray tap outside does not throw away what was typed. */
export function Sheet({ title, sub, onClose, keepOpen, children }: { title: string; sub?: React.ReactNode; onClose: () => void; keepOpen?: boolean; children: React.ReactNode }) {
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal forceMount>
      <Dialog.Overlay asChild forceMount>
        <motion.div className="fixed inset-0 z-[60] overflow-y-auto bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="flex min-h-full items-end justify-center pt-12 sm:items-center sm:p-6">
            <Dialog.Content asChild forceMount aria-describedby={undefined} onInteractOutside={(e) => { if (keepOpen) e.preventDefault(); }}
              onEscapeKeyDown={(e) => { if ((e.target as Element).matches?.('[role=combobox][aria-expanded=true]')) e.preventDefault(); }} /* closes the open list first */>
              <motion.div initial={{ y: 24, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, scale: 0.98 }} transition={{ duration: 0.25 }}
                className="glass-panel w-full max-w-[600px] rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none sm:rounded-3xl sm:p-6">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div className="min-w-0"><Dialog.Title className="text-[20px] font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{title}</Dialog.Title>{sub && <div className="mt-1 text-[13px] text-slate-600 [overflow-wrap:anywhere]">{sub}</div>}</div>
                  <Dialog.Close aria-label="ปิด" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition duration-150 hover:bg-slate-200 active:scale-95"><X size={18} /></Dialog.Close>
                </div>
                {children}
              </motion.div>
            </Dialog.Content>
          </div>
        </motion.div>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>;
}
