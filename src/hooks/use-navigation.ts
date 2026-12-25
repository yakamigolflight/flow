'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Role } from '@/lib/flow';

export const VIEWS = {
  home: 'หน้าแรก', expense: 'เบิกค่าใช้จ่าย', purchase: 'สั่งซื้อวัสดุ', subcontract: 'ตัดงาน ผรม.',
  approval: 'รออนุมัติ', files: 'ไฟล์แนบ', reports: 'รายงาน', master: 'ข้อมูลหลัก', users: 'จัดการผู้ใช้', trash: 'ถังขยะ', settings: 'ตั้งค่า',
} as const;
export type View = keyof typeof VIEWS;
const ADMIN_ONLY: View[] = ['master', 'users', 'trash'];
export const canOpen = (role: Role, v: View) => role === 'admin' || !ADMIN_ONLY.includes(v);

/** The current page lives in the URL hash, so the phone's back button and a refresh both work. */
export function useNavigation(role: Role) {
  const [view, setView] = useState<View>('home');
  useEffect(() => {
    const read = () => {
      const v = window.location.hash.slice(1) as View;
      setView(Object.hasOwn(VIEWS, v) && canOpen(role, v) ? v : 'home');
      window.scrollTo(0, 0);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [role]);
  const goto = useCallback((v: View) => { window.location.hash = v; }, []);
  return { view, goto };
}
