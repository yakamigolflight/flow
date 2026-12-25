'use client';
import { Check, ChevronRight, HardHat, Pencil, Receipt, ShoppingCart, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, message } from '@/lib/client';
import { canApprove, canDelete, canEdit, type Doc, FLOWS, type Kind, money, num, photosOf, type PublicUser, ROLE_LABEL, STEP_LABELS, vatOf } from '@/lib/flow';
import { PhotoThumb } from '@/components/cards/photo';
import { StatusBadge, UrgencyBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sheet } from '@/components/ui/dialog';
import { ErrorNote, Field, Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const ICON = { expense: Receipt, purchase: ShoppingCart, subcontract: HardHat };
export type DocActions = { me: PublicUser; open: (d: Doc) => void; edit: (d: Doc) => void; reject: (d: Doc) => void; remove: (d: Doc) => void; done: (msg: string) => void };

/** The buttons this user may use on this document. The API checks the same rules again. */
function Actions({ d, a }: { d: Doc; a: DocActions }) {
  const [vendor, setVendor] = useState(d.vendor || '');
  const [quote, setQuote] = useState(String(d.quote || ''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const approver = canApprove(a.me, d), buying = d.status === 'รอจัดซื้อ';
  async function approve() {
    setBusy(true); setError('');
    try { await api('docs.approve', { id: d.id, expected_updated_at: d.updatedAt, ...(buying && { vendor, quote }) }); a.done('อนุมัติแล้ว'); }
    catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  return <div className="mt-4 space-y-3 empty:hidden">
    {approver && d.status === 'รอ บัญชี' && <div className="space-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-[13px] text-slate-700">
      <p className="flex justify-between"><span>ยอดเงิน</span><span>{money(d.amount)}</span></p><p className="flex justify-between"><span>VAT 7%</span><span>{money(vatOf(d.amount))}</span></p>
      <p className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900"><span>ยอดจ่ายสุทธิ</span><span>{money(d.amount + vatOf(d.amount))}</span></p></div>}
    {approver && buying && <div className="grid grid-cols-2 gap-2"><Field label="ร้านค้า"><Input value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="ชื่อร้านค้า" /></Field><Field label="ราคาใบเสนอราคา"><Input inputMode="decimal" value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="0" /></Field></div>}
    <ErrorNote>{error}</ErrorNote>
    {(approver || canEdit(a.me, d) || canDelete(a.me, d)) && <div className="flex flex-wrap gap-2">
      {approver && <><Button disabled={busy} onClick={() => a.reject(d)} variant="danger" className="flex-1">ตีกลับ</Button><Button disabled={busy || (buying && (!vendor.trim() || !num(quote)))} onClick={approve} className="flex-1"><Check size={16} />อนุมัติ</Button></>}
      {canEdit(a.me, d) && <Button onClick={() => a.edit(d)} aria-label={`แก้ไข ${d.docNo}`} variant="secondary"><Pencil size={15} />แก้ไข</Button>}
      {canDelete(a.me, d) && <Button onClick={() => a.remove(d)} aria-label={`ลบ ${d.docNo}`} variant="danger"><Trash2 size={15} />ลบ</Button>}
    </div>}
  </div>;
}

/** One line in a short list. Opening it shows the details and the approval buttons. */
export function DocRow({ d, onOpen }: { d: Doc; onOpen: (d: Doc) => void }) {
  const Icon = ICON[d.kind];
  return <li><button onClick={() => onOpen(d)} className="flex w-full items-center gap-3 py-3 text-left">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary"><Icon size={20} /></span>
    <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[14px] font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]">{d.docNo} {d.title}</span><span className="mt-0.5 block truncate text-[12px] text-slate-500">{d.creator} · {new Date(d.date + 'T00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</span></span>
    <span className="flex shrink-0 flex-col items-end gap-1"><span className="text-[14px] font-bold text-slate-900">{money(d.amount)}</span><StatusBadge status={d.status} /></span>
    <ChevronRight size={18} className="shrink-0 text-slate-500" />
  </button></li>;
}

export function DocCard({ d, a }: { d: Doc; a: DocActions }) {
  const Icon = ICON[d.kind];
  const photos = photosOf(d).length;
  return <Card role="article" className="transition-transform duration-200 [contain-intrinsic-size:auto_260px] [content-visibility:auto] hover:-translate-y-0.5">
    <button onClick={() => a.open(d)} className="block w-full text-left">
      <span className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-accent"><Icon size={19} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]">{d.title}</span><span className="mt-0.5 block text-[13px] text-slate-500 [overflow-wrap:anywhere]">สถานที่โครงการ: {d.project || '—'}</span><span className="mt-1 block text-[12px] font-semibold text-accent">{d.docNo} • {d.date} • {d.creator}</span></span>
        <span className="shrink-0 text-[15px] font-bold text-slate-900">{money(d.amount)}</span>
      </span>
      <span className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500 [overflow-wrap:anywhere]">{d.detail}</span>
    </button>
    {d.status === 'ตีกลับ' && <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-[12px] text-red-700 [overflow-wrap:anywhere]">เหตุผลตีกลับ: {d.rejectReason}</p>}
    <div className="mt-3 flex flex-wrap items-center gap-2"><StatusBadge status={d.status} /><UrgencyBadge u={d.urgency} />{d.installment && <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{d.installment}</span>}{photos > 0 && <span className="text-[12px] text-slate-500">รูปแนบ {photos}</span>}</div>
    <Actions key={d.updatedAt} d={d} a={a} />
  </Card>;
}

export function Steps({ kind, status }: { kind: Kind; status?: Doc['status'] }) {
  const at = status ? FLOWS[kind].indexOf(status) : -1; // -1 for a rejected document: it starts again from the requester
  const last = FLOWS[kind].length - 1;
  return <ol className="grid grid-cols-5">{STEP_LABELS[kind].map((s, i) => {
    const done = i < at || at === last;
    return <li key={s} aria-current={i === at ? 'step' : undefined} className="relative flex flex-col items-center gap-1.5 text-center text-[11px] text-slate-600">
      {i > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full ${i <= at ? 'bg-primary' : 'bg-slate-300'}`} />}
      <span className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold ${done ? 'bg-primary text-white' : i === at ? 'bg-panel text-accent ring-2 ring-bar' : 'bg-panel text-slate-600 ring-1 ring-slate-300'}`}>{done ? <Check size={14} /> : i + 1}</span>{s}
    </li>;
  })}</ol>;
}

export function DocSheet({ d, a, onClose }: { d: Doc; a: DocActions; onClose: () => void }) {
  const line = (label: string, value?: React.ReactNode) => value ? <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">{label}</dt><dd className="text-right [overflow-wrap:anywhere]">{value}</dd></div> : null;
  const rows = [
    ...(d.expenseRows || []).map((r) => ({ name: r.desc, qty: String(r.category || ''), total: num(r.amount), photo: r.photo })),
    ...(d.purchaseRows || []).map((r) => ({ name: r.name, qty: `${r.qty} ${r.unit} x ${money(num(r.price))}`, total: num(r.qty) * num(r.price), photo: r.photo })),
    ...(d.boqRows || []).map((r) => ({ name: r.task, qty: `สัญญา ${r.contractQty} • ทำจริง ${r.actualQty} x ${money(num(r.price))}`, total: num(r.actualQty) * num(r.price), photo: r.photo })),
  ];
  return <Sheet title={d.title} sub={`${d.docNo} • ${d.creator}`} onClose={onClose}>
    <div className="space-y-5 text-[14px]">
      <div className="flex gap-2"><StatusBadge status={d.status} /><UrgencyBadge u={d.urgency} /></div>
      {d.status === 'ตีกลับ' && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-700">เหตุผลตีกลับ: {d.rejectReason}</p>}
      <Steps kind={d.kind} status={d.status} />
      <dl className="space-y-2 border-t border-slate-200 pt-4">
        {line('สถานที่โครงการ', d.project)}{line(d.kind === 'purchase' ? 'วันที่ต้องการใช้' : 'วันที่', d.date)}{line('ผู้รับเหมา', d.contractor)}{line('งวดงาน', d.installment)}
        {line('ร้านค้า', d.vendor)}{line('ราคาใบเสนอราคา', d.quote ? money(d.quote) : '')}{line('หักเบิกล่วงหน้า', d.advance ? money(d.advance) : '')}{line('หมายเหตุ', d.note)}
        {line(d.kind === 'subcontract' ? 'ยอดจ่ายสุทธิ (หักประกันผลงาน 5% แล้ว)' : 'ยอดเงิน', <strong className="text-[16px]">{money(d.amount)}</strong>)}
      </dl>
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50">{rows.map((r, i) => <li key={i} className="flex items-center gap-3 p-3">
        <div className="min-w-0 flex-1"><p className="font-medium text-slate-900 [overflow-wrap:anywhere]">{r.name || '—'}</p>{r.qty && <p className="text-[12px] text-slate-500">{r.qty}</p>}</div><span className="shrink-0 font-semibold">{money(r.total)}</span>
        {r.photo && <PhotoThumb path={r.photo} label={String(r.name || 'บรรทัดนี้')} className="h-14 w-14 shrink-0" />}
      </li>)}</ul>
      {d.history.length > 0 && <div><h3 className="mb-2 font-semibold text-slate-900">ประวัติการอนุมัติ</h3><ul className="space-y-1.5 text-[13px] text-slate-600">{d.history.map((h) => <li key={h.at}>{new Date(h.at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })} • {h.by} ({ROLE_LABEL[h.role]}) {h.action}{h.note && `: ${h.note}`}</li>)}</ul></div>}
      <Actions key={d.updatedAt} d={d} a={a} />
    </div>
  </Sheet>;
}

export function RejectSheet({ d, onClose, onDone }: { d: Doc; onClose: () => void; onDone: (msg: string) => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api('docs.reject', { id: d.id, expected_updated_at: d.updatedAt, reason }); onDone('ตีกลับแล้ว'); }
    catch (err) { setError(message(err)); setBusy(false); }
  }
  return <Sheet title="ตีกลับรายการ" sub={`${d.docNo} • ${d.title}`} onClose={onClose}><form onSubmit={submit} className="space-y-4">
    <Field label="เหตุผลที่ตีกลับ"><Textarea required maxLength={500} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="เช่น ใบเสร็จไม่ครบ / จำนวนไม่ตรง BOQ" /></Field>
    <ErrorNote>{error}</ErrorNote>
    <div className="grid grid-cols-2 gap-2"><Button type="button" onClick={onClose} variant="secondary">ยกเลิก</Button><Button disabled={busy || !reason.trim()} variant="danger">ตีกลับรายการ</Button></div>
  </form></Sheet>;
}

export function DeleteSheet({ d, toTrash, onClose, onDone }: { d: Doc; toTrash: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true); setError('');
    try { await api('docs.delete', { id: d.id, expected_updated_at: d.updatedAt }); onDone(toTrash ? 'ย้ายไปถังขยะแล้ว' : 'ลบรายการแล้ว'); }
    catch (err) { setError(message(err)); setBusy(false); }
  }
  return <Sheet title="ลบรายการนี้หรือไม่" sub={`${d.docNo} • ${d.title}`} onClose={onClose}><div className="space-y-4">
    {toTrash ? <p className="text-[14px] text-slate-700">รายการจะหายจากทุกหน้าและไม่นับยอด กู้คืนได้ที่ อื่นๆ → ถังขยะ (รูปแนบยังถูกลบเมื่อครบ 30 วันตามปกติ)</p> : <p className="text-[14px] text-red-700">รายการและรูปแนบที่ลบแล้วกู้คืนไม่ได้</p>}<ErrorNote>{error}</ErrorNote>
    <div className="grid grid-cols-2 gap-2"><Button onClick={onClose} variant="secondary">ยกเลิก</Button><Button disabled={busy} onClick={remove} variant="danger">ลบรายการ</Button></div>
  </div></Sheet>;
}
