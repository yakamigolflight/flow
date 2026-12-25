'use client';
import { Building2, Camera, LoaderCircle, Sparkles, Trash2, TriangleAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { api, message, post, uploadPhoto } from '@/lib/client';
import { CATEGORIES, categoryTotals, type Doc, expenseTotal, KIND_LABEL, type Kind, type Master, type MasterKey, money, num, PHOTO_DAYS, type PublicUser, purchaseTotal, type ReceiptRead, receiptMismatch, subcontractTotals, URGENCIES } from '@/lib/flow';
import { PhotoThumb } from '@/components/cards/photo';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/dialog';
import { ErrorNote, Field, Input, Select, Textarea } from '@/components/ui/input';

type FormRow = { key: string; photo: string; [field: string]: string };
type Column = { field: string; label: string; numeric?: boolean; list?: MasterKey };

/** The only things that differ between the three forms: the row fields and how a row adds up. */
const FORMS: Record<Kind, { rowsKey: 'expenseRows' | 'purchaseRows' | 'boqRows'; title: string; add: string; main: Column; rest: Column[]; total: (r: FormRow) => number }> = {
  expense: {
    rowsKey: 'expenseRows', title: 'รายการเบิก', add: '+ เพิ่มบรรทัด', main: { field: 'desc', label: 'รายการ เช่น ค่าสำรวจหน้างาน' },
    rest: [{ field: 'amount', label: 'ยอดเงิน', numeric: true }], total: (r) => num(r.amount),
  },
  purchase: {
    rowsKey: 'purchaseRows', title: 'รายการวัสดุโซล่าเซลล์', add: '+ เพิ่มรายการ', main: { field: 'name', label: 'ชื่อวัสดุ', list: 'materials' },
    rest: [{ field: 'unit', label: 'หน่วย' }, { field: 'qty', label: 'จำนวน', numeric: true }, { field: 'price', label: 'ราคาต่อหน่วย', numeric: true }], total: (r) => num(r.qty) * num(r.price),
  },
  subcontract: {
    rowsKey: 'boqRows', title: 'ตารางงาน BOQ', add: '+ เพิ่มงาน', main: { field: 'task', label: 'รายการงาน', list: 'boqTasks' },
    rest: [{ field: 'contractQty', label: 'ตามสัญญา', numeric: true }, { field: 'actualQty', label: 'ทำจริง', numeric: true }, { field: 'price', label: 'ราคาต่อหน่วย', numeric: true }], total: (r) => num(r.actualQty) * num(r.price),
  },
};

const NO_AI = { aiAmount: '', aiCategory: '', aiDesc: '' };
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD in the user's own time zone
const blankRow = (kind: Kind): FormRow => ({ key: crypto.randomUUID(), photo: '', category: '', [FORMS[kind].main.field]: '', ...Object.fromEntries(FORMS[kind].rest.map((c) => [c.field, ''])) });

function PhotoSlot({ path, userId, onChange, onBusy, onError }: { path: string; userId: string; onChange: (path: string) => void; onBusy: (delta: number) => void; onError: (msg: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); onBusy(1); onError('');
    try { onChange(await uploadPhoto(file, userId)); }
    catch (e) { onError('แนบรูปไม่สำเร็จ: ' + message(e)); }
    finally { setBusy(false); onBusy(-1); if (input.current) input.current.value = ''; }
  }
  if (path) return <div className="relative h-16 w-20 shrink-0">
    <PhotoThumb path={path} label="บรรทัดนี้" className="h-full w-full" />
    <button type="button" onClick={() => onChange('')} aria-label="เอารูปออก" className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white"><X size={14} /></button>
  </div>;
  return <>
    <button type="button" disabled={busy} onClick={() => input.current?.click()} className="flex h-16 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[11px] font-medium text-slate-600 hover:border-bar">
      {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Camera size={18} />}{busy ? 'กำลังส่ง' : 'แนบรูป'}
    </button>
    <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
  </>;
}

export default function FormSheet({ kind, initial, me, master, onClose, onSaved }: { kind: Kind; initial: Doc | null; me: PublicUser; master: Master | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const form = FORMS[kind];
  const [f, setF] = useState({
    project: initial?.project ?? '', date: initial?.date ?? today(), note: initial?.note ?? '',
    urgency: initial?.urgency ?? 'ปกติ', vendor: initial?.vendor ?? '', quote: String(initial?.quote || ''),
    contractor: initial?.contractor ?? '', installment: initial?.installment ?? 'งวด 1', advance: String(initial?.advance || ''),
  });
  const [rows, setRows] = useState<FormRow[]>(() => initial?.[form.rowsKey]?.map((r) => ({ ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v)])), photo: r.photo, category: String(r.category ?? ''), key: crypto.randomUUID() })) ?? [blankRow(kind)]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [reads, setReads] = useState<Record<string, string>>({}); // per photo: 'busy', 'done', or why the AI could not read it
  const [requestId] = useState(() => crypto.randomUUID()); // same id on a retry, so a lost reply can't create two documents
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));
  const setRow = (key: string, patch: Record<string, string>) => setRows((x) => x.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  /** Lets the AI fill in what is still empty on this row. Where it differs from what the person typed, they are asked. */
  async function readReceipt(key: string, path: string) {
    const state = (s: string) => setReads((x) => ({ ...x, [path]: s }));
    state('busy');
    try {
      const r = await post<ReceiptRead | null>('/api/receipt', { path });
      if (!r) return state('');
      setRows((x) => x.map((row) => (row.key !== key || row.photo !== path ? row : { ...row, desc: row.desc || [r.desc, r.shop].filter(Boolean).join(' • ').slice(0, 200), amount: row.amount || String(r.total), category: row.category || r.category, aiAmount: String(r.total), aiCategory: r.category, aiDesc: [r.desc, r.shop].filter(Boolean).join(' • ') })));
      state('done');
    } catch (e) { state(message(e)); }
  }
  const attach = (key: string, photo: string) => {
    setRow(key, { photo, ...NO_AI });
    if (photo && kind === 'expense') readReceipt(key, photo);
  };

  async function save(submit: boolean) {
    setBusy(true); setError('');
    try {
      await api('docs.save', {
        submit, idempotency_key: requestId, ...(initial && { id: initial.id, expected_updated_at: initial.updatedAt }),
        value: { kind, ...f, [form.rowsKey]: rows },
      });
      onSaved(submit ? 'ส่งอนุมัติแล้ว' : 'บันทึกแล้ว');
    } catch (e) { setError(message(e)); setBusy(false); }
  }

  const reading = rows.some((r) => reads[r.photo] === 'busy'), unsettled = rows.some((r) => receiptMismatch(r).length > 0);
  const sub = subcontractTotals(rows as any[], f.advance);
  const total = kind === 'expense' ? expenseTotal(rows as any[]) : purchaseTotal(rows as any[]);
  return <Sheet title={(initial ? 'แก้ไข' : 'สร้าง') + KIND_LABEL[kind]} sub={initial ? `เลขที่เอกสาร ${initial.docNo}` : 'ระบบออกเลขที่เอกสารให้เมื่อบันทึก'} onClose={onClose} keepOpen>
    <form onSubmit={(e) => { e.preventDefault(); save(true); }} className="space-y-4">
      {initial?.rejectReason && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-700">เหตุผลตีกลับ: {initial.rejectReason}</p>}
      <Field label="สถานที่โครงการ"><Input list="projects" value={f.project} onChange={(e) => set({ project: e.target.value })} placeholder="เช่น บ้านคุณสมชาย บางนา / โรงงาน ABC ชลบุรี" /><datalist id="projects">{master?.projects.map((x) => <option key={x} value={x} />)}</datalist></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={kind === 'purchase' ? 'วันที่ต้องการใช้' : 'วันที่'}><Input type="date" required value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        {kind === 'purchase' && <Field label="ความเร่งด่วน"><Select value={f.urgency} onChange={(e) => set({ urgency: e.target.value as typeof f.urgency })}>{URGENCIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>}
        {kind === 'subcontract' && <Field label="งวด"><Select value={f.installment} onChange={(e) => set({ installment: e.target.value })}>{['งวด 1', 'งวด 2', 'งวด 3'].map((x) => <option key={x}>{x}</option>)}</Select></Field>}
      </div>
      {kind === 'subcontract' && <Field label="ผรม. (เลือกหรือพิมพ์ชื่อ)"><Input list="contractors" required value={f.contractor} onChange={(e) => set({ contractor: e.target.value })} /><datalist id="contractors">{master?.contractors.map((x) => <option key={x} value={x} />)}</datalist></Field>}

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-slate-700">{form.title}</legend>
        <div className="space-y-3">{rows.map((r, i) => <div key={r.key} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex gap-2">
            <Input aria-label={`${form.main.label} บรรทัดที่ ${i + 1}`} list={form.main.list && 'row-options'} value={r[form.main.field]} onChange={(e) => setRow(r.key, { [form.main.field]: e.target.value })} placeholder={form.main.label} />
            {rows.length > 1 && <button type="button" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label={`ลบบรรทัดที่ ${i + 1}`} className="flex w-11 shrink-0 items-center justify-center rounded-xl text-red-700 hover:bg-red-50"><Trash2 size={18} /></button>}
          </div>
          <div className={`mt-2 grid gap-2 ${form.rest.length > 1 ? 'grid-cols-3' : ''}`}>{form.rest.map((c) => <Field key={c.field} label={c.label}><Input inputMode={c.numeric ? 'decimal' : undefined} value={r[c.field]} onChange={(e) => setRow(r.key, { [c.field]: e.target.value })} placeholder={c.numeric ? '0' : ''} /></Field>)}</div>
          {kind === 'expense' && <div className="mt-2"><Field label="หมวดหมู่"><Select value={r.category} onChange={(e) => setRow(r.key, { category: e.target.value })}><option value="">เลือกหมวดหมู่</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field></div>}
          {receiptMismatch(r).length > 0 ? <div role="alert" className="mt-3 rounded-xl border border-warning/50 bg-amber-50 p-3 text-[13px] text-slate-700">
            <p className="flex items-center gap-2 font-semibold text-slate-900"><TriangleAlert size={16} className="shrink-0 text-amber-700" />ที่กรอกไว้ไม่ตรงกับใบเสร็จ</p>
            {r.aiDesc && <p className="mt-0.5 [overflow-wrap:anywhere]">AI อ่านได้ว่า: {r.aiDesc}</p>}
            <dl className="mt-2 space-y-1.5">{receiptMismatch(r).map((m) => <div key={m.field}><dt className="font-medium">{m.label}</dt><dd className="flex flex-wrap gap-x-4"><span>ที่กรอก: {m.typed}</span><span>ใบเสร็จ: <strong className="text-accent">{m.read}</strong></span></dd></div>)}</dl>
            <div className="mt-3 grid grid-cols-2 gap-2"><Button type="button" variant="secondary" className="px-2 text-[13px]" onClick={() => setRow(r.key, NO_AI)}>ใช้ที่กรอกไว้</Button><Button type="button" className="px-2 text-[13px]" onClick={() => setRow(r.key, { amount: r.aiAmount, category: r.aiCategory })}>เปลี่ยนตาม AI</Button></div>
          </div>
            : reads[r.photo] && <p role="status" className="mt-2 flex items-center gap-2 text-[13px] text-slate-700">{reads[r.photo] === 'busy' ? <><LoaderCircle size={15} className="shrink-0 animate-spin" />AI กำลังอ่านใบเสร็จ…</> : <><Sparkles size={15} className="shrink-0 text-accent" />{reads[r.photo] === 'done' ? 'AI อ่านใบเสร็จแล้ว กรุณาตรวจอีกครั้งก่อนส่ง' : reads[r.photo]}</>}</p>}
          <div className="mt-3 flex items-center justify-between gap-3"><p className="text-[13px] font-semibold text-slate-700">ยอด {money(form.total(r))}</p>
            <PhotoSlot path={r.photo} userId={me.id} onChange={(photo) => attach(r.key, photo)} onBusy={(d) => setUploads((n) => n + d)} onError={setError} /></div>
        </div>)}</div>
        {form.main.list && <datalist id="row-options">{master?.[form.main.list].map((x) => <option key={x} value={x} />)}</datalist>}
        <Button type="button" onClick={() => setRows([...rows, blankRow(kind)])} variant="secondary" className="mt-3 w-full">{form.add}</Button>
        <p className="mt-2 text-[13px] text-slate-600">รูปแนบเก็บไว้ {PHOTO_DAYS} วัน แล้วระบบจะลบอัตโนมัติ</p>
      </fieldset>

      {kind === 'purchase' && <div className="rounded-2xl bg-slate-50 p-4">
        <h3 className="flex items-center gap-2 font-bold text-slate-800"><Building2 size={18} className="text-accent" />ส่วนจัดซื้อ (ใส่ภายหลังได้)</h3>
        <div className="mt-3 grid grid-cols-2 gap-3"><Field label="ร้านค้า"><Input value={f.vendor} onChange={(e) => set({ vendor: e.target.value })} placeholder="ชื่อร้านค้า" /></Field><Field label="ราคาใบเสนอราคา"><Input inputMode="decimal" value={f.quote} onChange={(e) => set({ quote: e.target.value })} placeholder="0" /></Field></div>
      </div>}
      <Field label="หมายเหตุ"><Textarea value={f.note} onChange={(e) => set({ note: e.target.value })} rows={2} placeholder="รายละเอียดเพิ่มเติม" /></Field>

      {kind === 'subcontract'
        ? <div className="space-y-2 rounded-2xl bg-primary-light p-4 text-[14px] text-slate-900">
          <p className="flex justify-between gap-3"><span className="text-slate-600">ยอดงานงวดนี้</span><span>{money(sub.work)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-slate-600">หักประกันผลงาน 5%</span><span className="text-red-700">− {money(sub.retention)}</span></p>
          <label className="flex items-center justify-between gap-3"><span className="text-slate-600">หักเบิกล่วงหน้า</span><input inputMode="decimal" value={f.advance} onChange={(e) => set({ advance: e.target.value })} placeholder="0" className="min-h-11 w-32 rounded-lg border border-slate-300 bg-white px-3 text-right text-[16px]" /></label>
          <p className="flex items-end justify-between gap-3 border-t border-slate-300 pt-3"><span className="font-semibold">ยอดจ่ายสุทธิ</span><strong className="text-[22px] leading-none text-accent">{money(sub.net)}</strong></p>
        </div>
        : <p className="flex items-center justify-between rounded-2xl bg-slate-100 px-4 py-3.5"><span className="font-medium text-slate-700">ยอดรวม</span><strong className="text-[20px] text-accent">{money(total)}</strong></p>}
      {kind === 'expense' && rows.length > 1 && total > 0 && <dl className="space-y-1.5 rounded-2xl bg-slate-50 px-4 py-3 text-[13px]"><div className="font-semibold text-slate-900">สรุปตามหมวดหมู่</div>{categoryTotals(rows as any[]).map((c) => <div key={c.label} className="flex justify-between gap-3"><dt>{c.label} ({c.count})</dt><dd className="font-medium text-slate-900">{money(c.total)}</dd></div>)}</dl>}
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" disabled={busy || uploads> 0} onClick={() => save(false)} variant="secondary">{initial ? 'บันทึกการแก้ไข' : 'บันทึกร่าง'}</Button>
        <Button disabled={busy || uploads> 0 || reading || unsettled}>{uploads> 0 ? 'รอรูปอัปโหลด…' : reading ? 'รอ AI อ่าน…' : 'ส่งอนุมัติ'}</Button>
      </div>
      {unsettled && <p className="text-center text-[13px] text-amber-800">มีรายการที่ไม่ตรงกับใบเสร็จ กรุณาเลือกก่อนส่งอนุมัติ</p>}
    </form>
  </Sheet>;
}
