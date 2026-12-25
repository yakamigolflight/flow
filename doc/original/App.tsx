import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Home, Receipt, ShoppingCart, HardHat, Plus, Search, X, Check, Clock, AlertTriangle, FileText, Building2, Camera, ChevronDown, LogOut, Pencil, Trash2 } from 'lucide-react';

type Kind = 'expense' | 'purchase' | 'subcontract';
type Tab = 'home' | Kind;
type Role = 'requester' | 'pe' | 'procurement' | 'accounting' | 'pm';
type StatusFilter = 'all' | 'waiting' | 'rejected' | 'approved' | 'paid';

type ExpenseRow = { desc: string; amount: string };
type PurchaseRow = { name: string; unit: string; qty: string; price: string };
type BoqRow = { task: string; contractQty: string; actualQty: string; price: string };

type Item = {
  id: string;
  kind: Kind;
  docNo: string;
  title: string;
  project: string;
  amount: number;
  status: string;
  detail: string;
  urgency?: 'ปกติ' | 'ด่วน' | 'ด่วนมาก';
  contractor?: string;
  installment?: string;
  creator: string;
  creatorRole: string;
  date: string;
  note?: string;
  vendor?: string;
  quote?: string;
  advance?: number;
  expenseRows?: ExpenseRow[];
  purchaseRows?: PurchaseRow[];
  boqRows?: BoqRow[];
  recordId?: string;
  collection?: string;
  rejectReason?: string;
};

const money = (n: number) => n.toLocaleString('th-TH', { maximumFractionDigits: 0 }) + ' บาท';
const num = (v: string) => Number(String(v).replace(/[^0-9.]/g, '')) || 0;

const PLACE_ALIASES: Record<string, string> = {
  'บ้านคุณสมชาย On-grid 5kW บางนา': 'บ้านคุณสมชาย บางนา',
  'โรงงาน ABC On-grid 100kW ชลบุรี': 'โรงงาน ABC ชลบุรี',
  'ร้านกาแฟ JR Hybrid 10kW + แบตเตอรี่': 'ร้านกาแฟ JR',
  'บ้านคุณนิด On-grid 3kW นนทบุรี': 'บ้านคุณนิด นนทบุรี',
};
const displayProject = (p?: string) => (p ? PLACE_ALIASES[p] || p : '');
const MATERIALS = ['แผง 550W', 'Inverter Huawei 5kW', 'Inverter Huawei 100kW', 'แบตเตอรี่ Luna 5kWh', 'Rail + Clamp', 'สาย PV 4mm2', 'เบรกเกอร์ DC/AC', 'ตู้ Combiner'];
const CONTRACTORS = ['ทีมติดตั้ง A งานติดตั้งแผง', 'ทีมไฟฟ้า B งานเดินสาย+ตู้ไฟ', 'ทีมหลังคา C งานโครงยึด'];
const BOQ_TASKS = ['ติดตั้งแผง (แผงละ)', 'ติดตั้ง Inverter (เครื่องละ)', 'เดินสาย PV (เมตรละ)', 'ติดตั้งโครงยึด (ชุดละ)'];

const roles: { id: Role; label: string; short: string; emoji: string; desc: string; person: string }[] = [
  { id: 'requester', label: 'ผู้ขอเบิก', short: 'ผู้ขอ', emoji: '📝', desc: 'สร้างรายการของตัวเอง', person: 'คุณกอล์ฟ' },
  { id: 'pe', label: 'PE', short: 'PE', emoji: '👷', desc: 'อนุมัติขั้นแรก ตรวจหน้างาน', person: 'คุณพี' },
  { id: 'procurement', label: 'จัดซื้อ', short: 'จัดซื้อ', emoji: '📦', desc: 'จัดหาวัสดุ ใส่ราคา/ร้านค้า', person: 'คุณบิว' },
  { id: 'accounting', label: 'บัญชี', short: 'บัญชี', emoji: '🧾', desc: 'ตรวจเอกสาร ยอดเงิน ภาษี', person: 'คุณแนน' },
  { id: 'pm', label: 'PM', short: 'PM', emoji: '✅', desc: 'อนุมัติสุดท้ายก่อนจ่าย', person: 'คุณเอ็ม' },
];
const roleLabel = (r: Role) => roles.find(x => x.id === r)?.label || r;
const roleShort = (r: Role) => roles.find(x => x.id === r)?.short || r;
const rolePerson = (r: Role) => roles.find(x => x.id === r)?.person || '';

const statusStyle = (s: string): { bg: string; color: string; dot: string } => {
  if (s === 'จ่ายแล้ว' || s === 'อนุมัติแล้ว') return { bg: '#dcfce7', color: '#166534', dot: '#16a34a' };
  if (s === 'ร่าง') return { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' };
  if (s === 'ตีกลับ') return { bg: '#fee2e2', color: '#991b1b', dot: '#dc2626' };
  if (s === 'รอ บัญชี') return { bg: '#ffedd5', color: '#9a3412', dot: '#f97316' };
  return { bg: '#dbeafe', color: '#1e40af', dot: '#2563eb' };
};

async function api(action: string, args: any) {
  const res = await fetch('actions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || 'เชื่อมต่อระบบไม่สำเร็จ');
  return json.data;
}

const kindLabel = (k: Kind) => k === 'expense' ? 'เบิกค่าใช้จ่าย' : k === 'purchase' ? 'สั่งซื้อวัสดุ' : 'ตัดงาน ผรม.';
const collectionOf = (k: Kind) => k === 'expense' ? 'bge_expenses' : k === 'purchase' ? 'bge_purchases' : 'bge_subcontracts';
const prefixOf = (k: Kind) => k === 'expense' ? 'EXP' : k === 'purchase' ? 'PO' : 'SUB';
const itemValue = (it: Omit<Item, 'id'> | Item) => ({
  kind: it.kind, docNo: it.docNo, title: it.title, project: it.project, amount: it.amount, status: it.status,
  detail: it.detail, urgency: it.urgency, contractor: it.contractor, installment: it.installment,
  creator: it.creator, creatorRole: it.creatorRole, date: it.date, note: it.note, vendor: it.vendor, quote: it.quote,
  advance: it.advance, expenseRows: it.expenseRows, purchaseRows: it.purchaseRows, boqRows: it.boqRows, rejectReason: it.rejectReason || '',
});

function StatusBadge({ status }: { status: string }) {
  const s = statusStyle(status);
  return <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium" style={{ background: s.bg, color: s.color }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: s.dot }} />{status}</span>;
}
function UrgencyBadge({ u }: { u?: string }) {
  if (!u) return null;
  const c = u === 'ด่วนมาก' ? { bg: '#fee2e2', color: '#991b1b' } : u === 'ด่วน' ? { bg: '#ffedd5', color: '#9a3412' } : { bg: '#f1f5f9', color: '#475569' };
  return <span className="inline-flex rounded-full px-2 py-1 text-[11px] font-semibold" style={{ background: c.bg, color: c.color }}>{u}</span>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>{children}</label>;
}
const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-[15px] text-slate-900 placeholder:text-slate-400';
const selectCls = inputCls + ' appearance-none pr-9';
function RowPhotoNote() {
  return <div className="flex h-full min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-1 text-center" aria-label="รูปแนบของบรรทัดนี้ยังไม่รองรับการอัปโหลด">
    <Camera size={18} className="shrink-0 text-slate-400" /><span className="text-[9px] font-medium leading-tight text-slate-500 [overflow-wrap:anywhere]">รูปยังไม่พร้อม</span>
  </div>;
}
function RetentionNote() {
  return <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-[12px] leading-relaxed text-slate-500 [overflow-wrap:anywhere]">รูปแนบของแต่ละบรรทัดยังไม่รองรับการอัปโหลดในเวอร์ชันนี้ จึงยังไม่มีรูปที่เก็บไว้ 30 วัน หรือให้ดาวน์โหลด</p>;
}

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'waiting', label: 'รออนุมัติ' },
  { id: 'rejected', label: 'ตีกลับ' },
  { id: 'approved', label: 'อนุมัติแล้ว' },
  { id: 'paid', label: 'จ่ายแล้ว' },
];
const matchesStatus = (it: Item, f: StatusFilter) => {
  if (f === 'all') return true;
  if (f === 'waiting') return ['รอ PE', 'รอ บัญชี', 'รอจัดซื้อ', 'รอ PM'].includes(it.status);
  if (f === 'rejected') return it.status === 'ตีกลับ';
  if (f === 'approved') return it.status === 'อนุมัติแล้ว';
  return it.status === 'จ่ายแล้ว';
};
const matchesSearch = (it: Item, q: string) => {
  if (!q.trim()) return true;
  const s = q.toLowerCase();
  return (it.title + ' ' + it.project + ' ' + it.docNo + ' ' + it.creator + ' ' + it.creatorRole + ' ' + it.detail).toLowerCase().includes(s);
};

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [activeRole, setActiveRole] = useState<Role | null>(null);
  const [pickedRole, setPickedRole] = useState<Role>('requester');
  const [saved, setSaved] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [toast, setToast] = useState('');
  const [formKind, setFormKind] = useState<Kind | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [detail, setDetail] = useState<Item | null>(null);
  const [rejectItem, setRejectItem] = useState<Item | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteItem, setDeleteItem] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [procData, setProcData] = useState<Record<string, { vendor: string; price: string }>>({});
  const currentRole: Role = activeRole ?? 'requester';

  const all = useMemo(() => saved, [saved]);
  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(''), 2600); };

  async function reloadRecords() {
    try {
      const lists = await Promise.all(['bge_expenses', 'bge_purchases', 'bge_subcontracts'].map(c => api('records.list', { collection: c })));
      const items: Item[] = [];
      lists.forEach((list: any, idx) => {
        const coll = ['bge_expenses', 'bge_purchases', 'bge_subcontracts'][idx];
        (list?.records || []).forEach((r: any) => {
          const v = r.value || {};
          items.push({
            id: 'saved-' + r.id, recordId: r.id, collection: coll, kind: v.kind, docNo: v.docNo || '',
            title: v.title || kindLabel(v.kind), project: v.project || '', amount: Number(v.amount) || 0,
            status: v.status || 'ร่าง', detail: v.detail || '', urgency: v.urgency, contractor: v.contractor,
            installment: v.installment, creator: v.creator || '', creatorRole: v.creatorRole || '', date: v.date || '',
            note: v.note, vendor: v.vendor, quote: v.quote, advance: Number(v.advance) || 0,
            expenseRows: v.expenseRows, purchaseRows: v.purchaseRows, boqRows: v.boqRows, rejectReason: v.rejectReason,
          });
        });
      });
      items.sort((a, b) => {
        const na = Number(String(a.docNo).split('-')[1] || 0);
        const nb = Number(String(b.docNo).split('-')[1] || 0);
        return nb - na;
      });
      setSaved(items); setLoadError('');
    } catch {
      setLoadError('เชื่อมต่อระบบไม่สำเร็จ — ข้อมูลที่บันทึกไว้จะแสดงหลังเชื่อมต่อสำเร็จ');
    } finally { setLoading(false); }
  }
  useEffect(() => { reloadRecords(); }, []);

  const nextDocNo = (kind: Kind) => {
    const prefix = prefixOf(kind);
    const max = all.filter(x => x.kind === kind).reduce((m, x) => {
      const n = Number(String(x.docNo || '').replace(prefix + '-', ''));
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 0);
    return `${prefix}-${String(max + 1).padStart(3, '0')}`;
  };

  async function saveItem(item: Omit<Item, 'id'>, isSubmit: boolean) {
    setBusy(true);
    const isEdit = !!editingItem;
    const value = itemValue({ ...item, status: isEdit ? (editingItem?.status || 'ร่าง') : (isSubmit ? 'รอ PE' : 'ร่าง') });
    try {
      if (isEdit && editingItem?.recordId && editingItem?.collection) {
        await api('records.replace', { collection: editingItem.collection, id: editingItem.recordId, value });
        await reloadRecords();
        showToast('บันทึกสำเร็จ');
      } else {
        await api('records.create', { collection: collectionOf(item.kind), value, idempotency_key: 'bge-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) });
        await reloadRecords();
        showToast(isSubmit ? 'บันทึกสำเร็จ' : 'บันทึกสำเร็จ');
      }
      setFormKind(null); setEditingItem(null); setDetail(null);
    } catch (e) {
      showToast('บันทึกไม่สำเร็จ ลองอีกครั้ง');
    } finally { setBusy(false); }
  }

  const nextStatus = (it: Item) => {
    const flows: Record<Kind, string[]> = {
      expense: ['ร่าง', 'รอ PE', 'รอ บัญชี', 'รอ PM', 'จ่ายแล้ว'],
      purchase: ['ร่าง', 'รอ PE', 'รอจัดซื้อ', 'รอ PM', 'อนุมัติแล้ว'],
      subcontract: ['ร่าง', 'รอ PE', 'รอ บัญชี', 'รอ PM', 'จ่ายแล้ว'],
    };
    const f = flows[it.kind]; const i = f.indexOf(it.status);
    return i >= 0 && i < f.length - 1 ? f[i + 1] : null;
  };

  const canApproveFor = (it: Item, role: Role | null) => {
    if (!role) return false;
    if (role === 'requester') return false;
    if (role === 'pe') return it.status === 'รอ PE';
    if (role === 'procurement') return it.status === 'รอจัดซื้อ';
    if (role === 'accounting') return it.status === 'รอ บัญชี';
    if (role === 'pm') return it.status === 'รอ PM';
    return false;
  };

  async function approve(it: Item) {
    const next = nextStatus(it);
    if (!next || !it.recordId || !it.collection) return;
    setBusy(true);
    try {
      await api('records.replace', { collection: it.collection, id: it.recordId, value: itemValue({ ...it, status: next, rejectReason: '' }) });
      await reloadRecords(); setDetail(null); showToast('อนุมัติสำเร็จ');
    } catch { showToast('อนุมัติไม่สำเร็จ ลองอีกครั้ง'); } finally { setBusy(false); }
  }
  async function doReject() {
    if (!rejectItem || !rejectReason.trim() || !rejectItem.recordId || !rejectItem.collection) return;
    setBusy(true);
    try {
      await api('records.replace', { collection: rejectItem.collection, id: rejectItem.recordId, value: itemValue({ ...rejectItem, status: 'ตีกลับ', rejectReason }) });
      await reloadRecords(); setRejectItem(null); setRejectReason(''); setDetail(null); showToast('บันทึกสำเร็จ');
    } catch { showToast('ตีกลับไม่สำเร็จ ลองอีกครั้ง'); } finally { setBusy(false); }
  }
  async function doDelete() {
    if (!deleteItem?.recordId || !deleteItem?.collection) return;
    setBusy(true);
    try {
      await api('records.delete', { collection: deleteItem.collection, id: deleteItem.recordId });
      await reloadRecords(); setDeleteItem(null); setDetail(null); showToast('ลบรายการสำเร็จ');
    } catch { showToast('ลบไม่สำเร็จ ลองอีกครั้ง'); } finally { setBusy(false); }
  }

  const pending = all.filter(x => ['รอ PE', 'รอ บัญชี', 'รอจัดซื้อ', 'รอ PM'].includes(x.status));
  const myDrafts = all.filter(x => x.creatorRole === roleLabel(currentRole) && x.status === 'ร่าง').length;
  const urgentToday = all.filter(x => x.urgency === 'ด่วนมาก').length;
  const listFor = (k: Kind) => all.filter(x => x.kind === k).filter(x => matchesSearch(x, search) && matchesStatus(x, statusFilter));

  const countForRole = (r: Role) => {
    if (r === 'requester') return all.filter(x => x.creatorRole === roleLabel(r)).length;
    if (r === 'pe') return all.filter(x => x.status === 'รอ PE').length;
    if (r === 'procurement') return all.filter(x => x.kind === 'purchase' && x.status === 'รอจัดซื้อ').length;
    if (r === 'accounting') return all.filter(x => x.status === 'รอ บัญชี').length;
    return all.filter(x => x.status === 'รอ PM').length;
  };
  const roleQueue = useMemo(() => {
    if (!activeRole) return [] as Item[];
    if (activeRole === 'requester') return all.filter(x => x.creatorRole === roleLabel('requester'));
    if (activeRole === 'pe') return all.filter(x => x.status === 'รอ PE');
    if (activeRole === 'procurement') return all.filter(x => x.kind === 'purchase' && x.status === 'รอจัดซื้อ');
    if (activeRole === 'accounting') return all.filter(x => x.status === 'รอ บัญชี');
    return all.filter(x => x.status === 'รอ PM');
  }, [activeRole, all]);
  const filteredRoleQueue = roleQueue.filter(x => matchesSearch(x, search) && matchesStatus(x, statusFilter));
  const roleQueueTotal = roleQueue.reduce((s, x) => s + x.amount, 0);
  const roleQueueVat = Math.round(roleQueueTotal * 0.07);
  const pmUpcoming = all.filter(x => ['รอ บัญชี', 'รอจัดซื้อ'].includes(x.status));
  const pmUpcomingTotal = pmUpcoming.reduce((s, x) => s + x.amount, 0);
  const roleHomeTitle: Record<Role, string> = {
    requester: 'รายการของฉัน',
    pe: 'งานรอ PE อนุมัติ',
    procurement: 'งานสั่งซื้อรอจัดซื้อ',
    accounting: 'งานรอตรวจสอบบัญชี',
    pm: 'งานรอ PM อนุมัติสุดท้าย',
  };
  const roleHomeSub: Record<Role, string> = {
    requester: 'สร้างและติดตามรายการของตัวเอง',
    pe: 'อนุมัติขั้นแรก ตรวจหน้างานก่อนส่งต่อ',
    procurement: 'จัดหาวัสดุ ใส่ราคาและร้านค้า',
    accounting: 'ตรวจเอกสาร ยอดเงิน และภาษี',
    pm: 'อนุมัติสุดท้ายก่อนจ่าย',
  };

  function ItemCard({ it }: { it: Item }) {
    const icon = it.kind === 'expense' ? <Receipt size={19} className="text-blue-600" /> : it.kind === 'purchase' ? <ShoppingCart size={19} className="text-blue-600" /> : <HardHat size={19} className="text-blue-600" />;
    const canApprove = canApproveFor(it, activeRole);
    const vat = Math.round(it.amount * 0.07);
    const proc = procData[it.id] || { vendor: '', price: '' };
    return <article className="rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <button onClick={() => setDetail(it)} className="min-w-0 flex-1 text-left">
          <div className="flex min-w-0 gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50">{icon}</div>
            <div className="min-w-0"><p className="font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]">{it.title}</p><p className="mt-0.5 text-[13px] text-slate-500 [overflow-wrap:anywhere]">สถานที่โครงการ: {displayProject(it.project) || '—'}</p><p className="mt-1 text-[12px] font-semibold text-blue-700">{it.docNo}{it.date ? ` • ${it.date}` : ''}{it.creator ? ` • ${it.creator}` : ''}</p></div></div>
        </button>
        <span className="shrink-0 text-[15px] font-bold text-slate-900">{money(it.amount)}</span>
      </div>
      <button onClick={() => setDetail(it)} className="mt-2.5 w-full text-left text-[13px] leading-relaxed text-slate-500 [overflow-wrap:anywhere]">{it.detail}</button>
      {it.rejectReason && <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-[12px] text-red-700 [overflow-wrap:anywhere]">เหตุผลตีกลับ: {it.rejectReason}</p>}
      {activeRole === 'accounting' && it.status === 'รอ บัญชี' && <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5 text-[13px] text-slate-700"><p className="flex justify-between"><span>ยอดเงิน</span><span>{money(it.amount)}</span></p><p className="flex justify-between"><span>VAT 7%</span><span>{money(vat)}</span></p><p className="mt-1 flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900"><span>ยอดจ่ายสุทธิ</span><span>{money(it.amount + vat)}</span></p></div>}
      {activeRole === 'procurement' && it.kind === 'purchase' && <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="block"><span className="mb-1 block text-[12px] font-medium text-slate-600">ร้านค้า</span><input value={proc.vendor} onChange={e => setProcData(prev => ({ ...prev, [it.id]: { ...proc, vendor: e.target.value } }))} placeholder="ชื่อร้านค้า" className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[13px]" /></label>
        <label className="block"><span className="mb-1 block text-[12px] font-medium text-slate-600">ราคาใบเสนอราคา</span><input inputMode="numeric" value={proc.price} onChange={e => setProcData(prev => ({ ...prev, [it.id]: { ...proc, price: e.target.value } }))} placeholder="0" className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[13px]" /></label>
        {proc.price && <p className="col-span-2 text-right text-[12px] font-semibold text-blue-700">ราคาที่ใส่: {money(num(proc.price))}</p>}
      </div>}
      <div className="mt-3 flex flex-wrap items-center gap-2"><StatusBadge status={it.status} /><UrgencyBadge u={it.urgency} />{it.installment && <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{it.installment}</span>}</div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {canApprove && <>
          <button onClick={() => setRejectItem(it)} className="flex-1 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-[14px] font-semibold text-red-600 active:bg-red-50">ตีกลับ</button>
          <button disabled={busy} onClick={() => approve(it)} className="flex-1 rounded-xl bg-blue-600 px-3 py-2.5 text-[14px] font-semibold text-white active:bg-blue-700 disabled:opacity-50">อนุมัติ</button>
        </>}
        <button onClick={() => { setEditingItem(it); setFormKind(it.kind); }} aria-label={`แก้ไข ${it.docNo}`} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] font-semibold text-slate-700"><Pencil size={15} /> แก้ไข</button>
        <button onClick={() => setDeleteItem(it)} aria-label={`ลบ ${it.docNo}`} className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2.5 text-[13px] font-semibold text-red-600"><Trash2 size={15} /> ลบ</button>
      </div>
    </article>;
  }

  const nav: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'หน้าแรก', icon: <Home size={22} /> },
    { id: 'expense', label: 'เบิกค่าใช้จ่าย', icon: <Receipt size={22} /> },
    { id: 'purchase', label: 'สั่งซื้อวัสดุ', icon: <ShoppingCart size={22} /> },
    { id: 'subcontract', label: 'ตัดงาน ผรม.', icon: <HardHat size={22} /> },
  ];

  const enterRole = () => { setActiveRole(pickedRole); setTab('home'); };
  const switchRole = (r: Role) => { setActiveRole(r); setPickedRole(r); setTab('home'); };
  const exitRole = () => { setActiveRole(null); setTab('home'); };
  const openCreate = (k: Kind) => { setEditingItem(null); setFormKind(k); };

  const filterBar = <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="กรองตามสถานะ">
    {FILTERS.map(f => <button key={f.id} onClick={() => setStatusFilter(f.id)} aria-pressed={statusFilter === f.id} className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold ${statusFilter === f.id ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>{f.label}</button>)}
  </div>;
  const searchBox = <div className="relative mt-4"><Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="ค้นหาเลขเอกสาร / สถานที่โครงการ / ชื่อผู้ขอ" className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-10 pr-4 text-[15px] placeholder:text-slate-400" /></div>;

  return <div data-safe-area-inset-root className="min-h-dvh bg-slate-100" style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)' }}>
    <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col bg-slate-100">
      {!activeRole ? <>
        <main className="flex-1 bg-white px-4 pb-8 pt-6">
          <div className="flex items-center gap-2.5"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-[15px] font-extrabold text-white">BGE</div><div><h1 className="text-[24px] font-bold leading-tight text-slate-900">BGE SolarPro</h1></div></div>
          <p className="mt-2 text-[14px] font-medium text-slate-700">บริษัทรับติดตั้งระบบโซล่าเซลล์</p>
          <p className="mt-1 text-[14px] text-slate-500">เลือกบทบาทเพื่อทดลองใช้งาน (Demo)</p>
          <p className="mt-1 text-[12px] text-slate-400">ไม่ใช่ระบบล็อกอินจริง ไม่มีการป้องกันข้อมูล เป็นแค่ตัวสลับมุมมองตาม Role เพื่อทดลอง</p>
          <div className="mt-5 space-y-3">
            {roles.map(r => {
              const count = countForRole(r.id);
              const selected = pickedRole === r.id;
              return <button key={r.id} onClick={() => setPickedRole(r.id)} aria-pressed={selected} className={`w-full rounded-2xl border-2 p-4 text-left transition ${selected ? 'border-blue-600 bg-blue-50/60 shadow-[0_4px_16px_rgba(37,99,235,0.10)]' : 'border-slate-100 bg-white shadow-sm'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[24px]">{r.emoji}</span>
                    <div className="min-w-0"><p className="font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{r.label}</p><p className="mt-0.5 text-[13px] text-slate-500">{r.desc} • {r.person}</p></div>
                  </div>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'}`}>{selected && <Check size={14} />}</span>
                </div>
                <p className="mt-3 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-semibold text-slate-700">{r.id === 'requester' ? `รายการของฉัน ${count} รายการ` : `ตัวอย่างงานที่ค้าง ${count} รายการ`}</p>
              </button>;
            })}
          </div>
          <button onClick={enterRole} className="mt-5 w-full rounded-2xl bg-blue-600 py-4 text-[16px] font-bold text-white active:bg-blue-700">เข้าสู่ระบบในบทบาทนี้</button>
          <p className="mt-3 text-center text-[12px] text-slate-400">กำลังเข้าด้วยบทบาท: {roleLabel(pickedRole)} • {rolePerson(pickedRole)}</p>
          {loadError && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[12px] text-amber-800">{loadError}</p>}
        </main>
      </> : <>
        <header data-safe-area-sticky-top className="sticky z-30 border-b border-slate-100 bg-white/95 backdrop-blur" style={{ top: 'var(--safe-area-inset-top)' }}>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2.5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-[15px] font-extrabold text-white">BGE</div><div><p className="text-[15px] font-bold leading-tight text-slate-900">BGE SolarPro</p><p className="text-[12px] leading-tight text-slate-500">ติดตั้งระบบโซล่าเซลล์ • เบิกจ่ายและอนุมัติ</p></div></div>
            <div className="flex items-center gap-2"><div className="hidden text-right min-[400px]:block"><p className="text-[13px] font-semibold leading-tight text-slate-900">{rolePerson(currentRole)} - {roleShort(currentRole)}</p><p className="text-[11px] leading-tight text-slate-500">โครงการโซล่าเซลล์</p></div><button aria-label={`แจ้งเตือน ${pending.length} รายการ`} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700"><Bell size={19} /><span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">{pending.length}</span></button></div>
          </div>
          <div className="border-t border-slate-100 bg-blue-50/70 px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-blue-800">กำลังใช้งานในบทบาท: {roleLabel(currentRole)} <span className="ml-1 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">Demo</span></p>
              <button onClick={exitRole} className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-blue-700"><LogOut size={14} /> เปลี่ยนบทบาท / ออกจากระบบ</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label="สลับบทบาทเร็ว">
              {roles.map(r => <button key={r.id} onClick={() => switchRole(r.id)} aria-pressed={currentRole === r.id} className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${currentRole === r.id ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{r.short}</button>)}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-32 pt-4">
          {tab === 'home' && <>
            <h1 className="text-[26px] font-bold leading-tight text-slate-900">{roleHomeTitle[currentRole]}</h1><p className="mt-1 text-[14px] text-slate-500">{roleHomeSub[currentRole]}</p>
            {currentRole === 'requester' && <div className="mt-4 rounded-2xl bg-blue-600 p-4 text-white">
              <p className="text-[13px] text-blue-100">รายการของฉัน</p><p className="mt-1 text-[30px] font-bold leading-none">{roleQueue.length} <span className="text-[15px] font-medium text-blue-100">รายการ</span></p>
              <p className="mt-2 text-[13px] text-blue-100">ร่าง {myDrafts} รายการ • ยอดรวม {money(roleQueueTotal)}</p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {(['expense', 'purchase', 'subcontract'] as Kind[]).map(k => <button key={k} onClick={() => openCreate(k)} className="flex flex-col items-center gap-1.5 rounded-xl bg-white px-1 py-3.5 text-blue-700"><Plus size={20} /><span className="text-[11px] font-bold leading-tight">สร้าง{kindLabel(k)}</span></button>)}
              </div>
            </div>}
            {currentRole === 'pe' && <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-end justify-between gap-3"><div><p className="text-[13px] text-slate-500">งานรอ PE อนุมัติ</p><p className="mt-1 text-[30px] font-bold leading-none text-slate-900">{roleQueue.length} <span className="text-[15px] font-medium text-slate-500">รายการ</span></p></div><p className="text-right text-[14px] font-bold text-blue-700">{money(roleQueueTotal)}</p></div>
              <p className="mt-2 text-[12px] text-slate-500">อนุมัติหรือตีกลับได้จากรายการด้านล่าง</p>
            </div>}
            {currentRole === 'procurement' && <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-[13px] text-slate-500">งานสั่งซื้อวัสดุที่รอจัดซื้อ</p><p className="mt-1 text-[30px] font-bold leading-none text-slate-900">{roleQueue.length} <span className="text-[15px] font-medium text-slate-500">รายการ</span></p>
              <p className="mt-2 text-[13px] text-slate-600">ใส่ร้านค้าและราคาใบเสนอราคาในแต่ละรายการด้านล่าง แล้วกดอนุมัติเมื่อพร้อม</p>
            </div>}
            {currentRole === 'accounting' && <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-end justify-between gap-3"><div><p className="text-[13px] text-slate-500">งานรอตรวจสอบ</p><p className="mt-1 text-[30px] font-bold leading-none text-slate-900">{roleQueue.length} <span className="text-[15px] font-medium text-slate-500">รายการ</span></p></div><div className="text-right"><p className="text-[12px] text-slate-500">ยอดจ่ายสุทธิ (รวม VAT)</p><p className="text-[20px] font-bold text-blue-700">{money(roleQueueTotal + roleQueueVat)}</p></div></div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]"><div className="rounded-xl bg-slate-50 px-3 py-2.5"><p className="text-slate-500">ยอดเงิน</p><p className="font-bold text-slate-900">{money(roleQueueTotal)}</p></div><div className="rounded-xl bg-slate-50 px-3 py-2.5"><p className="text-slate-500">VAT 7%</p><p className="font-bold text-slate-900">{money(roleQueueVat)}</p></div></div>
            </div>}
            {currentRole === 'pm' && <div className="mt-4 rounded-2xl bg-slate-900 p-4 text-white">
              <p className="text-[13px] text-slate-300">ยอดรวมงานรอ PM อนุมัติสุดท้าย</p><p className="mt-1 text-[34px] font-bold leading-none">{money(roleQueueTotal)}</p>
              <p className="mt-2 text-[13px] text-slate-300">{roleQueue.length} รายการรอตัดสินใจ • รายการที่กำลังจะถึง PM {pmUpcoming.length} รายการ • {money(pmUpcomingTotal)}</p>
            </div>}
            {searchBox}{filterBar}
            {loadError && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[12px] text-amber-800">{loadError}</p>}
            {loading && <p className="mt-4 text-center text-[14px] text-slate-500">กำลังโหลดข้อมูล…</p>}
            <div className="mt-5 flex items-center justify-between"><h2 className="text-[17px] font-bold text-slate-900">{roleHomeTitle[currentRole]}</h2><span className="text-[13px] text-slate-500">{filteredRoleQueue.length} รายการ</span></div>
            <div className="mt-3 space-y-3">{filteredRoleQueue.map(it => <ItemCard key={it.id} it={it} />)}{!loading && filteredRoleQueue.length === 0 && <p className="rounded-2xl bg-white p-4 text-center text-[14px] text-slate-500">ไม่พบรายการ</p>}</div>
            {currentRole === 'pm' && pmUpcoming.length > 0 && <>
              <h2 className="mt-6 text-[17px] font-bold text-slate-900">รายการที่กำลังจะถึง PM</h2>
              <div className="mt-3 space-y-3">{pmUpcoming.filter(x => matchesSearch(x, search) && matchesStatus(x, statusFilter)).slice(0, 4).map(it => <ItemCard key={'up-' + it.id} it={it} />)}</div>
            </>}
            {currentRole !== 'requester' && <>
              <h2 className="mt-6 text-[17px] font-bold text-slate-900">รายการรอดำเนินการอื่น</h2>
              <div className="mt-3 space-y-3">{pending.filter(x => !roleQueue.some(q => q.id === x.id)).filter(x => matchesSearch(x, search) && matchesStatus(x, statusFilter)).slice(0, 4).map(it => <ItemCard key={'other-' + it.id} it={it} />)}{pending.filter(x => !roleQueue.some(q => q.id === x.id)).length === 0 && <p className="rounded-2xl bg-white p-4 text-center text-[14px] text-slate-500">ไม่มีรายการอื่น</p>}</div>
            </>}
            {currentRole === 'requester' && <>
              <h2 className="mt-6 text-[17px] font-bold text-slate-900">สร้างรายการด่วน</h2>
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {(['expense', 'purchase', 'subcontract'] as Kind[]).map(k => <button key={k} onClick={() => openCreate(k)} className="flex flex-col items-center gap-2 rounded-2xl bg-blue-600 px-2 py-4 text-white active:bg-blue-700"><Plus size={22} /><span className="text-[12px] font-semibold leading-tight">{kindLabel(k)}</span></button>)}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[['รออนุมัติของฉัน', pending.filter(x => x.creatorRole === roleLabel('requester')).length, 'text-orange-600 bg-orange-50', <Clock key="c" size={18} />], ['รายการของฉัน', roleQueue.length, 'text-blue-600 bg-blue-50', <FileText key="f" size={18} />], ['งานด่วนวันนี้', urgentToday, 'text-red-600 bg-red-50', <AlertTriangle key="a" size={18} />]].map(([label, val, cls, icon]) => <div key={label as string} className="rounded-2xl bg-white p-3 shadow-sm"><div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${cls}`}>{icon}</div><p className="text-[22px] font-bold leading-none text-slate-900">{val}</p><p className="mt-1.5 text-[11px] font-medium leading-tight text-slate-500">{label}</p></div>)}
              </div>
            </>}
            {currentRole !== 'requester' && <div className="mt-6 grid grid-cols-3 gap-2.5">
              {[['งานค้างในบทบาทนี้', roleQueue.length, 'text-blue-600 bg-blue-50', <Clock key="c" size={18} />], ['รายการของฉัน (ร่าง)', myDrafts, 'text-blue-600 bg-blue-50', <FileText key="f" size={18} />], ['งานด่วนวันนี้', urgentToday, 'text-red-600 bg-red-50', <AlertTriangle key="a" size={18} />]].map(([label, val, cls, icon]) => <div key={label as string} className="rounded-2xl bg-white p-3 shadow-sm"><div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${cls}`}>{icon}</div><p className="text-[22px] font-bold leading-none text-slate-900">{val}</p><p className="mt-1.5 text-[11px] font-medium leading-tight text-slate-500">{label}</p></div>)}
            </div>}
          </>}
          {tab !== 'home' && <>
            <div className="flex items-start justify-between gap-3"><div><h1 className="text-[24px] font-bold leading-tight text-slate-900">{kindLabel(tab as Kind)}</h1><p className="mt-1 text-[14px] text-slate-500">{tab === 'expense' ? 'เบิกค่าใช้จ่ายหน้างานติดตั้งโซล่าเซลล์ตามขั้นตอนอนุมัติ' : tab === 'purchase' ? 'ขอสั่งซื้อแผง อินเวอร์เตอร์ และอุปกรณ์โซล่าเซลล์' : 'ตัดงานผู้รับเหมาติดตั้งโซล่าเซลล์ตามงวดงาน BOQ'}</p></div><button onClick={() => openCreate(tab as Kind)} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-[14px] font-semibold text-white"><Plus size={18} /> สร้างใหม่</button></div>
            {searchBox}{filterBar}
            {currentRole === 'accounting' && <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm"><p className="text-[13px] text-slate-500">ยอดรวมในหมวดนี้</p><p className="mt-1 text-[22px] font-bold text-slate-900">{money(listFor(tab as Kind).reduce((s, x) => s + x.amount, 0))}</p><p className="text-[12px] text-slate-500">VAT 7% {money(Math.round(listFor(tab as Kind).reduce((s, x) => s + x.amount, 0) * 0.07))} • ยอดจ่ายสุทธิ {money(Math.round(listFor(tab as Kind).reduce((s, x) => s + x.amount, 0) * 1.07))}</p></div>}
            {currentRole === 'pm' && <div className="mt-4 rounded-2xl bg-slate-900 p-4 text-white"><p className="text-[13px] text-slate-300">ยอดรวมในหมวดนี้</p><p className="mt-1 text-[26px] font-bold">{money(listFor(tab as Kind).reduce((s, x) => s + x.amount, 0))}</p></div>}
            <div className="mt-4 space-y-3">{listFor(tab as Kind).map(it => <ItemCard key={it.id} it={it} />)}{!loading && listFor(tab as Kind).length === 0 && <p className="rounded-2xl bg-white p-4 text-center text-[14px] text-slate-500">ไม่พบรายการ</p>}</div>
            {tab === 'expense' && <div className="mt-6 rounded-2xl bg-white p-4"><h2 className="font-bold text-slate-900">ขั้นตอนการอนุมัติ</h2><div className="mt-4 space-y-0">{['ผู้ขอเบิก', 'PE', 'บัญชี', 'PM', 'จ่ายแล้ว'].map((s, i, arr) => <div key={s} className="relative flex gap-3 pb-5 last:pb-0"><div className="flex flex-col items-center"><span className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold ${i < 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>{i < arr.length - 1 && <span className="w-0.5 flex-1 bg-slate-200" />}</div><p className="pt-0.5 text-[14px] font-medium text-slate-800">{s}</p></div>)}</div></div>}
          </>}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
          <div className="mx-auto grid max-w-[560px] grid-cols-4">{nav.map(n => <button key={n.id} onClick={() => setTab(n.id)} className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-semibold ${tab === n.id ? 'text-blue-600' : 'text-slate-400'}`}>{n.icon}{n.label}</button>)}</div>
        </nav>
        {formKind && <FormSheet kind={formKind} initial={editingItem} busy={busy} currentRole={currentRole} docNo={editingItem ? editingItem.docNo : nextDocNo(formKind)} onClose={() => { setFormKind(null); setEditingItem(null); }} onSubmit={(item, submit) => saveItem(item, submit)} />}
        {detail && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 pt-[max(1rem,var(--safe-area-inset-top))] pb-6"><div className="mx-auto flex min-h-full items-center justify-center px-4"><div className="w-full max-w-[520px] rounded-3xl bg-white p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3"><div><StatusBadge status={detail.status} /><h2 className="mt-3 text-[20px] font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{detail.title}</h2><p className="mt-1 text-[14px] text-slate-500 [overflow-wrap:anywhere]">สถานที่โครงการ: {displayProject(detail.project) || '—'}</p><p className="mt-1 text-[13px] font-semibold text-blue-700">{detail.docNo}{detail.date ? ` • ${detail.date}` : ''}{detail.creator ? ` • ${detail.creator}` : ''}</p></div><button onClick={() => setDetail(null)} aria-label="ปิด" className="rounded-full bg-slate-100 p-2"><X size={18} /></button></div>
          <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-[14px]"><p className="flex justify-between"><span className="text-slate-500">ยอดเงิน</span><strong>{money(detail.amount)}</strong></p><p className="flex justify-between gap-3"><span className="shrink-0 text-slate-500">รายละเอียด</span><span className="text-right [overflow-wrap:anywhere]">{detail.detail}</span></p>{detail.contractor && <p className="flex justify-between"><span className="text-slate-500">ผู้รับเหมา</span><span>{detail.contractor}</span></p>}{detail.installment && <p className="flex justify-between"><span className="text-slate-500">งวดงาน</span><span>{detail.installment}</span></p>}{detail.rejectReason && <p className="rounded-lg bg-red-50 px-2.5 py-2 text-[13px] text-red-700">เหตุผลตีกลับ: {detail.rejectReason}</p>}</div>
          {detail.kind === 'expense' && <div className="mt-5"><p className="mb-3 text-[13px] font-semibold text-slate-700">ขั้นตอนการอนุมัติ</p><div className="flex items-center">{['ผู้ขอเบิก', 'PE', 'บัญชี', 'PM', 'จ่ายแล้ว'].map((s, i, a) => <React.Fragment key={s}><div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${['ผู้ขอเบิก', 'PE'].includes(s) ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</div>{i < a.length - 1 && <div className="h-1 flex-1 bg-slate-200" />}</React.Fragment>)}</div><div className="mt-1.5 flex justify-between text-[10px] text-slate-500"><span>ผู้ขอเบิก</span><span>PE</span><span>บัญชี</span><span>PM</span><span>จ่ายแล้ว</span></div></div>}
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3"><p className="text-[13px] font-semibold text-slate-700">รูปแนบ</p><p className="mt-1 text-[12px] leading-relaxed text-slate-500">ยังไม่มีรูปแนบที่บันทึกไว้ การแนบรูปยังไม่รองรับการอัปโหลดในเวอร์ชันนี้</p></div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {canApproveFor(detail, activeRole) && <><button onClick={() => { setDetail(null); setRejectItem(detail); }} className="rounded-xl border border-red-200 py-3 font-semibold text-red-600">ตีกลับ</button><button disabled={busy} onClick={() => approve(detail)} className="rounded-xl bg-blue-600 py-3 font-semibold text-white disabled:opacity-50">อนุมัติ</button></>}
            <button onClick={() => { setDetail(null); setEditingItem(detail); setFormKind(detail.kind); }} className="rounded-xl border border-slate-200 py-3 font-semibold text-slate-700">แก้ไข</button>
            <button onClick={() => setDeleteItem(detail)} className="rounded-xl border border-red-200 py-3 font-semibold text-red-600">ลบรายการ</button>
          </div>
        </div></div></div>}
        {rejectItem && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 pt-[max(1rem,var(--safe-area-inset-top))] pb-6"><div className="mx-auto flex min-h-full items-center justify-center px-4"><div className="w-full max-w-[480px] rounded-3xl bg-white p-5"><div className="flex items-start justify-between"><h2 className="text-[19px] font-bold text-slate-900">ตีกลับรายการ</h2><button onClick={() => setRejectItem(null)} aria-label="ปิด" className="rounded-full bg-slate-100 p-2"><X size={18} /></button></div><p className="mt-1 text-[14px] text-slate-500 [overflow-wrap:anywhere]">{rejectItem.docNo} • {rejectItem.title}</p><label className="mt-4 block"><span className="mb-1.5 block text-[13px] font-medium text-slate-700">เหตุผลที่ตีกลับ</span><textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={4} placeholder="เช่น ใบเสร็จไม่ครบ / จำนวนไม่ตรง BOQ" className={inputCls} /></label><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={() => setRejectItem(null)} className="rounded-xl border border-slate-200 py-3 font-semibold text-slate-700">ยกเลิก</button><button disabled={!rejectReason.trim() || busy} onClick={doReject} className="rounded-xl bg-red-600 py-3 font-semibold text-white disabled:opacity-40">ยืนยันตีกลับ</button></div></div></div></div>}
        {deleteItem && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 pt-[max(1rem,var(--safe-area-inset-top))] pb-6"><div className="mx-auto flex min-h-full items-center justify-center px-4"><div className="w-full max-w-[480px] rounded-3xl bg-white p-5"><h2 className="text-[19px] font-bold text-slate-900">ลบรายการนี้หรือไม่</h2><p className="mt-2 text-[14px] text-slate-500 [overflow-wrap:anywhere]">{deleteItem.docNo} • {deleteItem.title}</p><p className="mt-1 text-[13px] text-red-600">รายการที่ลบแล้วจะกู้คืนไม่ได้</p><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={() => setDeleteItem(null)} className="rounded-xl border border-slate-200 py-3 font-semibold text-slate-700">ยกเลิก</button><button disabled={busy} onClick={doDelete} className="rounded-xl bg-red-600 py-3 font-semibold text-white disabled:opacity-40">ยืนยันลบ</button></div></div></div></div>}
      </>}
      {toast && <div className="fixed bottom-24 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-slate-900 px-4 py-3 text-[14px] font-semibold text-white shadow-xl"><Check size={18} className="text-emerald-400" />{toast}</div>}
    </div>
  </div>;
}

function FormSheet({ kind, initial, busy, currentRole, docNo, onClose, onSubmit }: { kind: Kind; initial: Item | null; busy: boolean; currentRole: Role; docNo: string; onClose: () => void; onSubmit: (item: Omit<Item, 'id'>, submit: boolean) => void }) {
  const [project, setProject] = useState(initial?.project || '');
  const [date, setDate] = useState(initial?.date || new Date().toISOString().slice(0, 10));
  const [error, setError] = useState('');
  const [expenseRows, setExpenseRows] = useState<ExpenseRow[]>(initial?.expenseRows?.length ? initial.expenseRows : [{ desc: 'ค่าสำรวจหน้างาน', amount: '1250' }]);
  const [note, setNote] = useState(initial?.note || '');
  const [purchaseRows, setPurchaseRows] = useState<PurchaseRow[]>(initial?.purchaseRows?.length ? initial.purchaseRows : [{ name: 'แผง 550W', unit: 'แผง', qty: '20', price: '6500' }, { name: 'Inverter Huawei 5kW', unit: 'เครื่อง', qty: '1', price: '38600' }]);
  const [vendor, setVendor] = useState(initial?.vendor || '');
  const [quote, setQuote] = useState(initial?.quote || '');
  const [urgency, setUrgency] = useState<'ปกติ' | 'ด่วน' | 'ด่วนมาก'>(initial?.urgency || 'ปกติ');
  const [contractor, setContractor] = useState(initial?.contractor || CONTRACTORS[0]);
  const [installment, setInstallment] = useState(initial?.installment || 'งวด 1');
  const [boq, setBoq] = useState<BoqRow[]>(initial?.boqRows?.length ? initial.boqRows : [{ task: 'ติดตั้งแผง (แผงละ)', contractQty: '100', actualQty: '60', price: '1200' }, { task: 'เดินสาย PV (เมตรละ)', contractQty: '100', actualQty: '40', price: '850' }]);
  const [advance, setAdvance] = useState(String(initial?.advance ?? '5000'));

  const expenseTotal = expenseRows.reduce((s, r) => s + num(r.amount), 0);
  const purchaseTotal = purchaseRows.reduce((s, r) => s + num(r.qty) * num(r.price), 0);
  const workTotal = boq.reduce((s, r) => s + num(r.actualQty) * num(r.price), 0);
  const retention = Math.round(workTotal * 0.05);
  const net = Math.max(0, workTotal - retention - num(advance));

  const submit = (isSubmit: boolean) => {
    setError('');
    const base = { docNo, project, date, creator: rolePerson(currentRole), creatorRole: roleLabel(currentRole), status: initial?.status || 'ร่าง' as string };
    if (kind === 'expense') {
      if (expenseTotal <= 0) { setError('กรุณากรอกยอดเงินอย่างน้อย 1 บรรทัด'); return; }
      const detail = expenseRows.map(r => `${r.desc || 'ค่าใช้จ่าย'} ${money(num(r.amount))}`).join(' • ') + (note ? ` • ${note}` : '') + ` • ${date}`;
      onSubmit({ kind, title: 'เบิก ' + (expenseRows[0]?.desc || 'ค่าใช้จ่าย'), amount: expenseTotal, detail, note, expenseRows, ...base }, isSubmit);
    }
    if (kind === 'purchase') {
      if (purchaseTotal <= 0) { setError('กรุณากรอกจำนวนและราคาอย่างน้อย 1 รายการ'); return; }
      const detail = purchaseRows.map(r => `${r.name} ${num(r.qty)} ${r.unit} x ${money(num(r.price))}`).join(' • ') + ` • ต้องการใช้ ${date}` + (vendor ? ` • ร้าน ${vendor}` : '') + (quote ? ` • ใบเสนอราคา ${money(num(quote))}` : '');
      onSubmit({ kind, title: 'สั่งซื้อ ' + (purchaseRows[0]?.name || 'วัสดุโซล่าเซลล์'), amount: purchaseTotal, detail, urgency, vendor, quote, purchaseRows, ...base }, isSubmit);
    }
    if (kind === 'subcontract') {
      if (workTotal <= 0) { setError('กรุณากรอกปริมาณทำจริงและราคาอย่างน้อย 1 งาน'); return; }
      const detail = boq.map(r => `${r.task} ทำจริง ${num(r.actualQty)} x ${money(num(r.price))}`).join(' • ') + ` • ยอดงาน ${money(workTotal)} • ${installment} • ${date}`;
      onSubmit({ kind, title: 'ตัดงาน ' + contractor, amount: net, detail, contractor, installment, advance: num(advance), boqRows: boq, ...base }, isSubmit);
    }
  };

  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 pt-[max(1rem,var(--safe-area-inset-top))] pb-6"><div className="mx-auto flex min-h-full items-end justify-center px-3 sm:items-center"><div className="w-full max-w-[560px] rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
    <div className="mb-5 flex items-start justify-between"><div><h2 className="text-[21px] font-bold text-slate-900">{initial ? 'แก้ไข' : 'สร้าง'}{kindLabel(kind)}</h2><p className="mt-0.5 text-[13px] text-slate-500">เลขที่เอกสาร {docNo} • ผู้สร้าง {rolePerson(currentRole)} ({roleLabel(currentRole)}) • {date}</p></div><button onClick={onClose} aria-label="ปิดฟอร์ม" className="rounded-full bg-slate-100 p-2"><X size={18} /></button></div>
    {error && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
    {kind === 'expense' && <div className="space-y-4">
      <Field label="สถานที่โครงการ"><input value={project} onChange={e => setProject(e.target.value)} placeholder="พิมพ์สถานที่โครงการ เช่น บ้านคุณสมชาย บางนา / โรงงาน ABC ชลบุรี" className={inputCls} /></Field>
      <Field label="วันที่"><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} /></Field>
      <div><div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-medium text-slate-700">รายการเบิก (หลายบรรทัด)</p><button onClick={() => setExpenseRows([...expenseRows, { desc: '', amount: '0' }])} className="text-[13px] font-semibold text-blue-600">+ เพิ่มบรรทัด</button></div>
        <div className="space-y-2">{expenseRows.map((r, i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)_86px_50px] gap-2"><div className="min-w-0"><input value={r.desc} onChange={e => setExpenseRows(expenseRows.map((x, j) => j === i ? { ...x, desc: e.target.value } : x))} placeholder="รายการ เช่น ค่าสำรวจหน้างาน" className={inputCls} /></div><div className="min-w-0"><input inputMode="numeric" value={r.amount} onChange={e => setExpenseRows(expenseRows.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} placeholder="ยอดเงิน" className={inputCls} /></div><RowPhotoNote /></div>)}</div></div>
      <RetentionNote />
      <Field label="หมายเหตุ"><textarea value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder="รายละเอียดเพิ่มเติม" className={inputCls} /></Field>
      <div className="flex items-center justify-between rounded-2xl bg-blue-50 px-4 py-3.5"><span className="font-medium text-slate-700">ยอดรวม</span><strong className="text-[20px] text-blue-700">{money(expenseTotal)}</strong></div>
      {initial ? <button disabled={busy} onClick={() => submit(false)} className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white disabled:opacity-50">บันทึกการแก้ไข</button> : <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => submit(false)} className="rounded-xl border border-slate-200 py-3.5 font-semibold text-slate-700 disabled:opacity-50">บันทึกร่าง</button><button disabled={busy} onClick={() => submit(true)} className="rounded-xl bg-blue-600 py-3.5 font-semibold text-white disabled:opacity-50">ส่งอนุมัติ</button></div>}
    </div>}
    {kind === 'purchase' && <div className="space-y-4">
      <Field label="สถานที่โครงการ"><input value={project} onChange={e => setProject(e.target.value)} placeholder="พิมพ์สถานที่โครงการ เช่น บ้านคุณสมชาย บางนา / โรงงาน ABC ชลบุรี" className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="วันที่ต้องการใช้"><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} /></Field><Field label="ความเร่งด่วน"><div className="relative"><select value={urgency} onChange={e => setUrgency(e.target.value as any)} className={selectCls}>{['ปกติ', 'ด่วน', 'ด่วนมาก'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /></div></Field></div>
      <div><div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-medium text-slate-700">รายการวัสดุโซล่าเซลล์</p><button onClick={() => setPurchaseRows([...purchaseRows, { name: '', unit: 'ชิ้น', qty: '1', price: '0' }])} className="text-[13px] font-semibold text-blue-600">+ เพิ่มรายการ</button></div>
        <div className="space-y-2">{purchaseRows.map((r, i) => <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"><input list="bge-materials" value={r.name} onChange={e => setPurchaseRows(purchaseRows.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} placeholder="ชื่อวัสดุ" className={inputCls} /><datalist id="bge-materials">{MATERIALS.map(m => <option key={m} value={m} />)}</datalist><div className="mt-2 grid grid-cols-3 gap-2"><input value={r.unit} onChange={e => setPurchaseRows(purchaseRows.map((x, j) => j === i ? { ...x, unit: e.target.value } : x))} placeholder="หน่วย" className={inputCls} /><input inputMode="numeric" value={r.qty} onChange={e => setPurchaseRows(purchaseRows.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))} placeholder="จำนวน" className={inputCls} /><input inputMode="numeric" value={r.price} onChange={e => setPurchaseRows(purchaseRows.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} placeholder="ราคาต่อหน่วย" className={inputCls} /></div><div className="mt-2 flex items-end justify-between gap-2"><p className="text-[13px] font-semibold text-slate-700">ยอด {money(num(r.qty) * num(r.price))}</p><div className="w-[104px] shrink-0"><RowPhotoNote /></div></div></div>)}</div></div>
      <RetentionNote />
      <div className="rounded-2xl bg-slate-50 p-4"><h3 className="flex items-center gap-2 font-bold text-slate-800"><Building2 size={18} className="text-blue-600" /> ส่วนจัดซื้อ</h3><div className="mt-3 grid grid-cols-2 gap-3"><Field label="ร้านค้า"><input value={vendor} onChange={e => setVendor(e.target.value)} placeholder="ชื่อร้านค้า" className={inputCls} /></Field><Field label="ราคาใบเสนอราคา"><input inputMode="numeric" value={quote} onChange={e => setQuote(e.target.value)} placeholder="0" className={inputCls} /></Field></div><div className="mt-3 flex justify-between border-t border-slate-200 pt-3"><span className="font-medium text-slate-600">ราคารวม (จำนวน x ราคาต่อหน่วย)</span><strong className="text-blue-700">{money(purchaseTotal)}</strong></div></div>
      {initial ? <button disabled={busy} onClick={() => submit(false)} className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white disabled:opacity-50">บันทึกการแก้ไข</button> : <button disabled={busy} onClick={() => submit(true)} className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white disabled:opacity-50">ส่งอนุมัติ</button>}
    </div>}
    {kind === 'subcontract' && <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3"><Field label="เลือก ผรม."><div className="relative"><select value={contractor} onChange={e => setContractor(e.target.value)} className={selectCls}>{CONTRACTORS.map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /></div></Field><Field label="เลือกงวด"><div className="relative"><select value={installment} onChange={e => setInstallment(e.target.value)} className={selectCls}>{['งวด 1', 'งวด 2', 'งวด 3'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /></div></Field></div>
      <Field label="สถานที่โครงการ"><input value={project} onChange={e => setProject(e.target.value)} placeholder="พิมพ์สถานที่โครงการ เช่น บ้านคุณสมชาย บางนา / โรงงาน ABC ชลบุรี" className={inputCls} /></Field>
      <Field label="วันที่"><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} /></Field>
      <div><div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-medium text-slate-700">ตารางงาน BOQ</p><button onClick={() => setBoq([...boq, { task: '', contractQty: '0', actualQty: '0', price: '0' }])} className="text-[13px] font-semibold text-blue-600">+ เพิ่มงาน</button></div>
        <div className="space-y-2">{boq.map((r, i) => <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"><input list="bge-boq" value={r.task} onChange={e => setBoq(boq.map((x, j) => j === i ? { ...x, task: e.target.value } : x))} placeholder="รายการงาน" className={inputCls} /><datalist id="bge-boq">{BOQ_TASKS.map(t => <option key={t} value={t} />)}</datalist><div className="mt-2 grid grid-cols-3 gap-2"><Field label="ตามสัญญา"><input inputMode="numeric" value={r.contractQty} onChange={e => setBoq(boq.map((x, j) => j === i ? { ...x, contractQty: e.target.value } : x))} className={inputCls} /></Field><Field label="ทำจริง"><input inputMode="numeric" value={r.actualQty} onChange={e => setBoq(boq.map((x, j) => j === i ? { ...x, actualQty: e.target.value } : x))} className={inputCls} /></Field><Field label="ราคาต่อหน่วย"><input inputMode="numeric" value={r.price} onChange={e => setBoq(boq.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} className={inputCls} /></Field></div><div className="mt-2 flex items-end justify-between gap-2"><p className="text-[13px] font-semibold text-slate-700">ยอดงาน {money(num(r.actualQty) * num(r.price))}</p><div className="w-[104px] shrink-0"><RowPhotoNote /></div></div></div>)}</div></div>
      <div className="rounded-2xl bg-slate-900 p-4 text-white"><div className="space-y-2 text-[14px]"><p className="flex justify-between"><span className="text-slate-300">ยอดงานงวดนี้ (ทำจริง x ราคาต่อหน่วย)</span><span>{money(workTotal)}</span></p><p className="flex justify-between"><span className="text-slate-300">หักประกันผลงาน 5%</span><span className="text-red-300">− {money(retention)}</span></p><div className="flex items-center justify-between gap-3"><span className="text-slate-300">หักเบิกล่วงหน้า</span><input inputMode="numeric" value={advance} onChange={e => setAdvance(e.target.value)} className="w-28 rounded-lg border border-white/20 bg-white/10 px-2 py-1.5 text-right text-white" /></div></div><div className="mt-3 flex items-end justify-between border-t border-white/15 pt-3"><span className="font-semibold">ยอดจ่ายสุทธิ</span><strong className="text-[26px] leading-none text-emerald-300">{money(net)}</strong></div></div>
      <RetentionNote />
      {initial ? <button disabled={busy} onClick={() => submit(false)} className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white disabled:opacity-50">บันทึกการแก้ไข</button> : <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => submit(false)} className="rounded-xl border border-slate-200 py-3.5 font-semibold text-slate-700 disabled:opacity-50">บันทึกร่าง</button><button disabled={busy} onClick={() => submit(true)} className="rounded-xl bg-blue-600 py-3.5 font-semibold text-white disabled:opacity-50">ส่งอนุมัติ</button></div>}
    </div>}
  </div></div></div>;
}
