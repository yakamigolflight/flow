'use client';
import { HardHat, LayoutDashboard, MoreHorizontal, Receipt, ShoppingCart } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';
import type { View } from '@/hooks/use-navigation';
import { useLens } from '@/hooks/use-lens';
import type { Role } from '@/lib/flow';
import { BottomNavItem } from './bottom-nav-item';
import { MORE_VIEWS, MoreMenu } from './more-menu';

const ITEMS = [['home', 'แดชบอร์ด', LayoutDashboard], ['expense', 'เบิกจ่าย', Receipt], ['purchase', 'สั่งซื้อ', ShoppingCart], ['subcontract', 'ตัดงาน ผรม.', HardHat]] as const;

export function BottomNavigation({ view, todo, role, onGo }: { view: View; todo: number; role: Role; onGo: (v: View) => void }) {
  const [more, setMore] = useState(false);
  const lens = useLens<HTMLElement>(32);
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMore(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [more]);
  const go = (v: View) => { setMore(false); onGo(v); };
  return <>
    {lens.svg}
    {more && <div className="fixed inset-0 z-40" onClick={() => setMore(false)} aria-hidden />}
    <nav ref={lens.ref} style={lens.style} aria-label="เมนูหลัก" className="glass-panel fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-[640px] rounded-[2rem] p-1.5">
      <div className="grid grid-cols-5 gap-0.5">
        {ITEMS.map(([v, label, Icon]) => <BottomNavItem key={v} label={label} Icon={Icon} active={view === v} badge={v === 'home' ? todo : 0} onClick={() => go(v)} />)}
        <BottomNavItem label="เพิ่มเติม" Icon={MoreHorizontal} active={MORE_VIEWS.includes(view)} onClick={() => setMore(!more)} aria-expanded={more} aria-controls="more-menu" />
      </div>
    </nav>
    <AnimatePresence>{more && <MoreMenu role={role} view={view} onPick={go} />}</AnimatePresence>
  </>;
}
