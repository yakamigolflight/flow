'use client';
import { HardHat, Home, KeyRound, LogOut, MoreHorizontal, Receipt, ShoppingCart, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { Kind } from '@/lib/flow';

export type Tab = 'home' | Kind;
const ITEMS = [
  { id: 'home', label: 'หน้าแรก', Icon: Home }, { id: 'expense', label: 'เบิกจ่าย', Icon: Receipt },
  { id: 'purchase', label: 'สั่งซื้อ', Icon: ShoppingCart }, { id: 'subcontract', label: 'ตัดงาน ผรม.', Icon: HardHat },
] as const;
const cell = 'relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-semibold ';

export default function BottomNav({ tab, badge, isAdmin, onTab, onUsers, onPassword, onLogout }: {
  tab: Tab; badge: number; isAdmin: boolean; onTab: (t: Tab) => void; onUsers: () => void; onPassword: () => void; onLogout: () => void;
}) {
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMore(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [more]);
  const menu = [
    ...(isAdmin ? [{ label: 'จัดการผู้ใช้', Icon: Users, run: onUsers }] : []),
    { label: 'เปลี่ยนรหัสผ่าน', Icon: KeyRound, run: onPassword },
    { label: 'ออกจากระบบ', Icon: LogOut, run: onLogout },
  ];
  return <>
    {more && <div className="fixed inset-0 z-40" onClick={() => setMore(false)} aria-hidden />}
    <nav aria-label="เมนูหลัก" className="glass-panel fixed inset-x-0 bottom-0 z-50 rounded-t-3xl px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
      <div className="relative mx-auto grid max-w-[640px] grid-cols-5">
        <AnimatePresence>
          {more && <motion.div id="more-menu" initial={{ opacity: 0, scale: 0.92, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92, y: 8 }} transition={{ duration: 0.25 }}
            className="absolute bottom-full right-0 mb-4 w-56 origin-bottom-right rounded-2xl border border-slate-100 bg-white/95 p-2 shadow-[0_8px_32px_rgba(31,55,90,0.14)]">
            {menu.map(({ label, Icon, run }, i) => <motion.button key={label} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }} onClick={() => { setMore(false); run(); }}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] font-medium text-slate-700 hover:bg-blue-50"><Icon size={18} className="text-blue-600" />{label}</motion.button>)}
          </motion.div>}
        </AnimatePresence>
        {ITEMS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return <motion.button key={id} whileTap={{ scale: 0.95 }} onClick={() => { setMore(false); onTab(id); }} aria-current={active ? 'page' : undefined} className={cell + (active ? 'text-blue-700' : 'text-slate-500')}>
            {active && <motion.span layoutId="bottom-nav-indicator" className="absolute inset-0 rounded-2xl bg-blue-100" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
            <motion.span className="relative" animate={{ scale: active ? 1.1 : 1 }} transition={{ duration: 0.18 }}><Icon size={22} />
              {id === 'home' && badge > 0 && <span className="absolute -right-3 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{badge}</span>}
            </motion.span>
            <span className="relative">{label}</span>
          </motion.button>;
        })}
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setMore(!more)} aria-expanded={more} aria-controls="more-menu" className={cell + (more ? 'text-blue-700' : 'text-slate-500')}><MoreHorizontal size={22} />เพิ่มเติม</motion.button>
      </div>
    </nav>
  </>;
}
