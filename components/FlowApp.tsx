'use client';
import { Check, Plus, Search } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, message, post } from '@/lib/client';
import { canApprove, type Doc, isPending, type Kind, KIND_LABEL, KINDS, money, type PublicUser, type Role, ROLE_LABEL, vatOf } from '@/lib/flow';
import { PasswordSheet, UsersSheet } from './Account';
import BottomNav, { type Tab } from './BottomNav';
import { DeleteSheet, DocCard, type DocActions, DocSheet, RejectSheet, Steps } from './DocViews';
import FormSheet from './FormSheet';
import { btnPrimary, cardCls, Logo } from './ui';

const FILTERS = [['all', 'ทั้งหมด'], ['waiting', 'รออนุมัติ'], ['draft', 'ร่าง'], ['rejected', 'ตีกลับ'], ['done', 'อนุมัติ/จ่ายแล้ว']] as const;
type Filter = (typeof FILTERS)[number][0];
const matches = (d: Doc, f: Filter) => f === 'all' || (f === 'waiting' ? isPending(d.status) : f === 'draft' ? d.status === 'ร่าง' : f === 'rejected' ? d.status === 'ตีกลับ' : d.status === 'จ่ายแล้ว' || d.status === 'อนุมัติแล้ว');

const HOME: Record<Role, [title: string, sub: string]> = {
  requester: ['รายการของฉัน', 'สร้างและติดตามรายการของตัวเอง'],
  pe: ['งานรอ PE อนุมัติ', 'อนุมัติขั้นแรก ตรวจหน้างานก่อนส่งต่อ'],
  procurement: ['งานสั่งซื้อรอจัดซื้อ', 'จัดหาวัสดุ ใส่ราคาและร้านค้า'],
  accounting: ['งานรอตรวจสอบบัญชี', 'ตรวจเอกสาร ยอดเงิน และภาษี'],
  pm: ['งานรอ PM อนุมัติสุดท้าย', 'อนุมัติสุดท้ายก่อนจ่าย'],
  admin: ['งานที่กำลังรออนุมัติ', 'ดูภาพรวมทุกขั้นตอน จัดการผู้ใช้ที่เมนูเพิ่มเติม'],
};
const TAB_SUB: Record<Kind, string> = {
  expense: 'เบิกค่าใช้จ่ายหน้างานติดตั้งโซล่าเซลล์', purchase: 'ขอสั่งซื้อแผง อินเวอร์เตอร์ และอุปกรณ์โซล่าเซลล์', subcontract: 'ตัดงานผู้รับเหมาติดตั้งโซล่าเซลล์ตามงวดงาน BOQ',
};
const sum = (list: Doc[]) => list.reduce((s, d) => s + d.amount, 0);

type Open = { type: 'form'; kind: Kind; doc: Doc | null } | { type: 'detail' | 'reject' | 'delete'; doc: Doc } | { type: 'users' | 'password' } | null;

export default function FlowApp({ me }: { me: PublicUser }) {
  const [tab, setTab] = useState<Tab>('home');
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<Open>(null);
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(async () => {
    try { setDocs((await api<{ docs: Doc[] }>('docs.list')).docs); setLoadError(''); }
    catch (e) { setLoadError(message(e)); }
  }, []);
  useEffect(() => {
    load();
    window.addEventListener('focus', load); // others approve in the meantime: refresh when coming back to the app
    return () => window.removeEventListener('focus', load);
  }, [load]);

  const say = (msg: string) => { setToast(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 2600); };
  const done = (msg: string) => { setOpen(null); say(msg); load(); };
  const close = () => { setOpen(null); load(); };
  const goto = (t: Tab) => { setTab(t); setFilter('all'); setSearch(''); window.scrollTo(0, 0); };
  const create = (kind: Kind) => setOpen({ type: 'form', kind, doc: null });
  const a: DocActions = {
    me, done, open: (doc) => setOpen({ type: 'detail', doc }), edit: (doc) => setOpen({ type: 'form', kind: doc.kind, doc }),
    reject: (doc) => setOpen({ type: 'reject', doc }), remove: (doc) => setOpen({ type: 'delete', doc }),
  };

  const all = docs ?? [];
  const pending = all.filter((d) => isPending(d.status));
  const queue = me.role === 'requester' ? all : me.role === 'admin' ? pending : all.filter((d) => canApprove(me, d));
  const mine = all.filter((d) => d.creatorId === me.id && me.role !== 'requester');
  const todo = me.role === 'requester' ? all.filter((d) => d.status === 'ตีกลับ').length : me.role === 'admin' ? 0 : queue.length;
  const others = me.role === 'admin' || me.role === 'requester' ? [] : pending.filter((d) => !canApprove(me, d) && d.creatorId !== me.id);
  const q = search.trim().toLowerCase();
  const visible = (list: Doc[]) => list.filter((d) => matches(d, filter) && (!q || [d.docNo, d.title, d.project, d.creator, d.detail].join(' ').toLowerCase().includes(q)));

  const section = (title: string, list: Doc[], empty: string) => {
    const shown = visible(list);
    return <section className="mt-6"><div className="flex items-baseline justify-between"><h2 className="text-[17px] font-bold text-slate-900">{title}</h2>{docs && <span className="text-[13px] text-slate-500">{shown.length} รายการ</span>}</div>
      <div className="mt-3 grid items-start gap-3 md:grid-cols-2">{shown.map((d) => <DocCard key={d.id} d={d} a={a} />)}</div>
      {!docs && !loadError && <p className="py-6 text-center text-[14px] text-slate-500">กำลังโหลดข้อมูล…</p>}
      {docs && !shown.length && <p className={cardCls + ' text-center text-[14px] text-slate-500'}>{list.length ? 'ไม่พบรายการที่ตรงกับการค้นหา' : empty}</p>}
    </section>;
  };
  const totals = (list: Doc[], label: string) => <div className={`mt-4 rounded-3xl p-5 ${me.role === 'pm' ? 'bg-slate-900 text-white' : 'bg-blue-600 text-white'}`}>
    <p className="text-[13px] opacity-85">{label}</p>
    <div className="mt-1 flex flex-wrap items-end justify-between gap-2"><p className="text-[30px] font-bold leading-none">{list.length} <span className="text-[15px] font-medium">รายการ</span></p><p className="text-[22px] font-bold leading-none">{money(sum(list))}</p></div>
    {me.role === 'accounting' && <p className="mt-3 text-[13px]">VAT 7% {money(vatOf(sum(list)))} • ยอดจ่ายสุทธิ {money(sum(list) + vatOf(sum(list)))}</p>}
  </div>;
  const filters = <>
    <div className="relative mt-4"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" aria-label="ค้นหา" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาเลขเอกสาร / สถานที่ / ชื่อผู้ขอ" className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-[16px] placeholder:text-slate-400" /></div>
    <div role="group" aria-label="กรองตามสถานะ" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto p-0.5">{FILTERS.map(([id, label]) => <button key={id} onClick={() => setFilter(id)} aria-pressed={filter === id} className={`min-h-11 shrink-0 rounded-full border px-4 text-[13px] font-semibold transition ${filter === id ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{label}</button>)}</div>
    {loadError && <p role="alert" className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-[13px] text-amber-800">{loadError} <button onClick={load} className="font-semibold underline">ลองอีกครั้ง</button></p>}
  </>;

  return <MotionConfig reducedMotion="user">
    <div inert={!!open}>
      <header className="glass-panel sticky top-0 z-30 pt-[env(safe-area-inset-top)]"><div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5"><Logo /><div><p className="font-bold leading-tight text-slate-900">BGEFlow</p><p className="text-[12px] text-slate-500">เบิกจ่ายและอนุมัติ</p></div></div>
        <div className="min-w-0 text-right"><p className="truncate text-[14px] font-semibold text-slate-900">{me.name}</p><p className="text-[12px] text-slate-500">{ROLE_LABEL[me.role]}</p></div>
      </div></header>
      <main className="mx-auto max-w-5xl px-4 pb-36 pt-5">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {tab === 'home' ? <>
            <h1 className="text-[26px] font-bold leading-tight text-slate-900">{HOME[me.role][0]}</h1><p className="mt-1 text-[14px] text-slate-500">{HOME[me.role][1]}</p>
            {totals(queue, me.role === 'requester' ? `ร่าง ${all.filter((d) => d.status === 'ร่าง').length} • รออนุมัติ ${pending.length} • ตีกลับ ${todo}` : 'งานในคิวนี้')}
            <div className="mt-3 grid grid-cols-3 gap-2.5">{KINDS.map((k) => <button key={k} onClick={() => create(k)} className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white px-1 text-[12px] font-semibold text-blue-700 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition active:scale-95"><Plus size={20} />{KIND_LABEL[k]}</button>)}</div>
            {filters}
            {section(me.role === 'requester' ? 'รายการทั้งหมด' : HOME[me.role][0], queue, me.role === 'requester' ? 'ยังไม่มีรายการ กดปุ่มด้านบนเพื่อสร้างรายการแรก' : 'ไม่มีงานค้างในคิวนี้')}
            {mine.length > 0 && section('รายการที่ฉันสร้าง', mine, '')}
            {others.length > 0 && section('รายการที่อยู่ขั้นตอนอื่น', others, '')}
          </> : <>
            <div className="flex items-start justify-between gap-3"><div><h1 className="text-[24px] font-bold leading-tight text-slate-900">{KIND_LABEL[tab]}</h1><p className="mt-1 text-[14px] text-slate-500">{TAB_SUB[tab]}</p></div><button onClick={() => create(tab)} className={btnPrimary + ' shrink-0'}><Plus size={18} />สร้างใหม่</button></div>
            {(me.role === 'accounting' || me.role === 'pm') && totals(visible(all.filter((d) => d.kind === tab)), 'ยอดรวมในหมวดนี้')}
            {filters}
            {section('รายการ', all.filter((d) => d.kind === tab), 'ยังไม่มีรายการ กดสร้างใหม่เพื่อเริ่ม')}
            <section className={cardCls + ' mt-6'}><h2 className="mb-4 font-bold text-slate-900">ขั้นตอนการอนุมัติ</h2><Steps kind={tab} /></section>
          </>}
        </motion.div>
      </main>
      <BottomNav tab={tab} badge={todo} isAdmin={me.role === 'admin'} onTab={goto} onUsers={() => setOpen({ type: 'users' })} onPassword={() => setOpen({ type: 'password' })}
        onLogout={() => post('/api/auth/logout').then(() => window.location.reload(), (e) => say(message(e)))} />
    </div>
    <AnimatePresence>
      {open?.type === 'form' && <FormSheet key="form" kind={open.kind} initial={open.doc} me={me} onClose={close} onSaved={done} />}
      {open?.type === 'detail' && <DocSheet key="detail" d={open.doc} a={a} onClose={close} />}
      {open?.type === 'reject' && <RejectSheet key="reject" d={open.doc} onClose={close} onDone={done} />}
      {open?.type === 'delete' && <DeleteSheet key="delete" d={open.doc} onClose={close} onDone={done} />}
      {open?.type === 'users' && <UsersSheet key="users" onClose={close} onDone={say} />}
      {open?.type === 'password' && <PasswordSheet key="password" onClose={close} onDone={say} />}
    </AnimatePresence>
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-28 z-[70] flex justify-center px-4">{toast && <p className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-[14px] font-semibold text-white shadow-lg"><Check size={18} className="text-emerald-400" />{toast}</p>}</div>
  </MotionConfig>;
}
