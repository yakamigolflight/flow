'use client';
import { HardHat, House, MoreHorizontal, Receipt, ShoppingCart } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';
import type { View } from '@/hooks/use-navigation';
import type { Role } from '@/lib/flow';
import { BottomNavItem } from './bottom-nav-item';
import { MORE_VIEWS, MoreMenu } from './more-menu';

const ITEMS = [['home', 'หน้าแรก', House], ['expense', 'เบิกค่าใช้จ่าย', Receipt], ['purchase', 'สั่งซื้อวัสดุ', ShoppingCart], ['subcontract', 'ตัดงาน ผรม.', HardHat]] as const;

export function BottomNavigation({ view, todo, role, onGo }: { view: View; todo: number; role: Role; onGo: (v: View) => void }) {
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMore(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [more]);
  const go = (v: View) => { setMore(false); onGo(v); };
  return <>
    <nav aria-label="เมนูหลัก" className="glass-panel fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[720px] rounded-t-[2rem] border-b-0 px-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2">
      <div className="grid grid-cols-5 gap-0.5">
        {ITEMS.map(([v, label, Icon]) => <BottomNavItem key={v} label={label} Icon={Icon} active={view === v && !more} badge={v === 'home' ? todo : 0} onClick={() => go(v)} />)}
        <BottomNavItem label="อื่นๆ" Icon={MoreHorizontal} active={more || MORE_VIEWS.includes(view)} onClick={() => setMore(!more)} aria-expanded={more} aria-controls="more-menu" />
      </div>
    </nav>
    <AnimatePresence>{more && <MoreMenu role={role} view={view} todo={todo} onPick={go} onClose={() => setMore(false)} />}</AnimatePresence>
  </>;
}
