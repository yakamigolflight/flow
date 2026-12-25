'use client';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

export function BottomNavItem({ label, Icon, active, badge = 0, ...props }: { label: string; Icon: LucideIcon; active: boolean; badge?: number; onClick: () => void; 'aria-expanded'?: boolean; 'aria-controls'?: string }) {
  return <motion.button {...props} aria-current={active ? 'page' : undefined} initial={false} animate={active ? 'active' : 'idle'} whileHover="hover" whileTap={{ scale: 0.95 }}
    className={`relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-[1.6rem] px-0.5 text-[11px] font-semibold transition-colors duration-200 ${active ? 'text-accent' : 'text-slate-600 hover:text-accent'}`}>
    {active && <motion.span layoutId="bottom-nav-indicator" className="absolute inset-0 rounded-[1.6rem] bg-gradient-to-b from-[#dce9ff] to-[#c6dbff]" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
    <motion.span className="relative" variants={{ idle: { scale: 1 }, hover: { scale: 1.08 }, active: { scale: 1.12 } }} transition={{ duration: 0.18 }}><Icon size={24} fill={active && label === 'หน้าแรก' ? 'currentColor' : 'none'} />
      {badge > 0 && <span className="absolute -right-3 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{badge}</span>}
    </motion.span>
    <motion.span className="relative" variants={{ idle: { opacity: 1 }, hover: { opacity: 1 }, active: { opacity: [0.3, 1] } }} transition={{ duration: 0.2 }}>{label}</motion.span>
  </motion.button>;
}
