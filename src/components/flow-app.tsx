'use client';
import { Check } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation, VIEWS } from '@/hooks/use-navigation';
import { usePhotos } from '@/hooks/use-photos';
import { api, message } from '@/lib/client';
import { canApprove, type Doc, type Kind, type Master, type PublicUser } from '@/lib/flow';
import { DeleteSheet, type DocActions, DocSheet, RejectSheet } from './cards/document-card';
import { ExpiryNotice } from './cards/photo';
import FormSheet from './forms/document-form';
import { AppHeader } from './layout/app-header';
import { BottomNavigation } from './layout/bottom-navigation';
import { DashboardView } from './views/dashboard-view';
import { ApprovalView, DocumentsView } from './views/documents-view';
import { FilesView } from './views/files-view';
import { MasterView } from './views/master-view';
import { ReportsView } from './views/reports-view';
import { SettingsView } from './views/settings-view';
import { TrashView } from './views/trash-view';
import { UsersView } from './views/users-view';

type Open = { type: 'form'; kind: Kind; doc: Doc | null } | { type: 'detail' | 'reject' | 'delete'; doc: Doc } | null;

export default function FlowApp({ me }: { me: PublicUser }) {
  const { view, goto } = useNavigation(me.role);
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [master, setMaster] = useState<Master | null>(null);
  const [loadError, setLoadError] = useState('');
  const [open, setOpen] = useState<Open>(null);
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(async () => {
    try {
      const [d, m] = await Promise.all([api<{ docs: Doc[] }>('docs.list'), api<Master>('master.get')]);
      setDocs(d.docs); setMaster(m); setLoadError('');
    } catch (e) { setLoadError(message(e)); }
  }, []);
  useEffect(() => {
    load();
    window.addEventListener('focus', load); // others approve in the meantime: refresh when coming back to the app
    return () => window.removeEventListener('focus', load);
  }, [load]);

  const say = (msg: string) => { setToast(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 2600); };
  const done = (msg: string) => { setOpen(null); say(msg); load(); };
  const close = () => { setOpen(null); load(); };
  const create = (kind: Kind) => setOpen({ type: 'form', kind, doc: null });
  const a: DocActions = {
    me, done, open: (doc) => setOpen({ type: 'detail', doc }), edit: (doc) => setOpen({ type: 'form', kind: doc.kind, doc }),
    reject: (doc) => setOpen({ type: 'reject', doc }), remove: (doc) => setOpen({ type: 'delete', doc }),
  };
  // What is waiting for this person: documents at their step, plus their own that came back.
  const queue = (docs ?? []).filter((d) => canApprove(me, d) || (d.status === 'ตีกลับ' && d.creatorId === me.id));
  const photos = usePhotos(docs, me);

  return <MotionConfig reducedMotion="user">
    <AppHeader me={me} title={VIEWS[view]} todo={queue.length + photos.expiring.length} onBell={() => goto(!queue.length && photos.expiring.length ? 'files' : 'approval')} onProfile={() => goto('settings')} />
    <main className="mx-auto max-w-6xl px-4 pb-36 pt-6 sm:px-6">
      {loadError && <p role="alert" className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-[14px] text-amber-800">{loadError} <button onClick={load} className="min-h-11 px-2 font-semibold underline">ลองอีกครั้ง</button></p>}
      <motion.div key={view} initial={{ y: 8 }} animate={{ y: 0 }} transition={{ duration: 0.2 }}>
        {(view === 'home' || view === 'approval') && <ExpiryNotice photos={photos} onView={() => goto('files')} />}
        {view === 'home' && <DashboardView docs={docs} queue={queue} a={a} onGo={goto} />}
        {(view === 'expense' || view === 'purchase' || view === 'subcontract') && <DocumentsView kind={view} docs={docs} a={a} onCreate={create} />}
        {view === 'approval' && <ApprovalView docs={docs} queue={queue} a={a} />}
        {view === 'files' && <FilesView docs={docs} photos={photos} onOpen={a.open} />}
        {view === 'reports' && <ReportsView docs={docs} />}
        {view === 'master' && <MasterView master={master} onSaved={(m) => { setMaster(m); say('บันทึกข้อมูลหลักแล้ว'); }} />}
        {view === 'users' && <UsersView say={say} />}
        {view === 'trash' && <TrashView onRestored={(msg) => { say(msg); load(); }} />}
        {view === 'settings' && <SettingsView me={me} say={say} />}
      </motion.div>
    </main>
    <BottomNavigation view={view} todo={queue.length} role={me.role} onGo={goto} />
    <AnimatePresence>
      {open?.type === 'form' && <FormSheet key="form" kind={open.kind} initial={open.doc} me={me} master={master} onClose={close} onSaved={done} />}
      {open?.type === 'detail' && <DocSheet key="detail" d={open.doc} a={a} onClose={close} />}
      {open?.type === 'reject' && <RejectSheet key="reject" d={open.doc} onClose={close} onDone={done} />}
      {open?.type === 'delete' && <DeleteSheet key="delete" d={open.doc} toTrash={me.role === 'admin'} onClose={close} onDone={done} />}
    </AnimatePresence>
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(5.25rem+env(safe-area-inset-top))] z-[70] flex justify-center px-4">{toast && <p className="flex items-center gap-2 rounded-full glass-panel px-4 py-3 text-[14px] font-semibold text-slate-900"><Check size={18} className="text-green-700" />{toast}</p>}</div>
  </MotionConfig>;
}
