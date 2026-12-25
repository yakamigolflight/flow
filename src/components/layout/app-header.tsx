'use client';
import { Bell } from 'lucide-react';
import { type PublicUser, ROLE_LABEL } from '@/lib/flow';
import { Logo } from './logo';

export function AppHeader({ me, title, todo, onBell, onProfile }: { me: PublicUser; title: string; todo: number; onBell: () => void; onProfile: () => void }) {
  return <header className="glass-panel sticky border-x-0 border-t-0 shadow-none top-0 z-30 pt-[env(safe-area-inset-top)]"><div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
    <div className="flex min-w-0 items-center gap-2.5"><Logo /><div className="min-w-0"><p className="font-bold leading-tight text-slate-900">BGEFlow</p><p className="truncate text-[13px] text-slate-500">{title}</p></div></div>
    <div className="flex items-center gap-1">
      <button onClick={onBell} aria-label={todo ? `มีงานรอดำเนินการ ${todo} รายการ` : 'ไม่มีงานรอดำเนินการ'} className="relative flex h-11 w-11 items-center justify-center rounded-full text-slate-600 transition duration-150 hover:bg-primary-light active:scale-95">
        <Bell size={20} />{todo > 0 && <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{todo}</span>}
      </button>
      <button onClick={onProfile} aria-label={`โปรไฟล์ของ ${me.name}`} className="flex min-h-11 items-center gap-2.5 rounded-full p-1 transition duration-150 hover:bg-primary-light active:scale-95 sm:pr-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light font-semibold text-accent">{[...me.name.replace(/^คุณ/, '')].find((c) => /[ก-ฮa-z]/i.test(c)) ?? '?'}</span>
        <span className="hidden max-w-40 text-left sm:block"><span className="block truncate text-[14px] font-semibold leading-tight text-slate-900">{me.name}</span><span className="block text-[12px] text-slate-500">{ROLE_LABEL[me.role]}</span></span>
      </button>
    </div>
  </div></header>;
}
