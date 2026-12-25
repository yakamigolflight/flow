import { z } from 'zod';

/** Document types, approval steps and amount formulas. Shared by the screens and the API, so both follow the same rules. */

export const KINDS = ['expense', 'purchase', 'subcontract'] as const;
export type Kind = (typeof KINDS)[number];
export const ROLES = ['requester', 'pe', 'procurement', 'accounting', 'pm', 'admin'] as const;
export type Role = (typeof ROLES)[number];
export type Status = 'ร่าง' | 'รอ PE' | 'รอ บัญชี' | 'รอจัดซื้อ' | 'รอ PM' | 'จ่ายแล้ว' | 'อนุมัติแล้ว' | 'ตีกลับ';
/** Receipt categories for expense rows. The AI picks one and the person can change it. */
export const CATEGORIES = ['น้ำมัน/เดินทาง', 'วัสดุ/อุปกรณ์', 'เครื่องมือ/เช่าอุปกรณ์', 'อาหาร/เครื่องดื่ม', 'ที่พัก', 'ขนส่ง', 'ค่าแรง/ค่าบริการ', 'ค่าธรรมเนียม/สาธารณูปโภค', 'อื่น ๆ'] as const;
export const NO_CATEGORY = 'ยังไม่ระบุหมวด';
/** What the AI returns for one receipt photo. */
export const receiptRead = z.object({ readable: z.boolean(), desc: z.string(), shop: z.string(), total: z.number(), category: z.enum(CATEGORIES) });
export type ReceiptRead = z.output<typeof receiptRead>;
export const URGENCIES = ['ปกติ', 'ด่วน', 'ด่วนมาก'] as const;

export const KIND_LABEL: Record<Kind, string> = { expense: 'เบิกค่าใช้จ่าย', purchase: 'สั่งซื้อวัสดุ', subcontract: 'ตัดงาน ผรม.' };
export const COLLECTION: Record<Kind, string> = { expense: 'bge_expenses', purchase: 'bge_purchases', subcontract: 'bge_subcontracts' };
export const PREFIX: Record<Kind, string> = { expense: 'EXP', purchase: 'PO', subcontract: 'SUB' };
export const ROLE_LABEL: Record<Role, string> = { requester: 'ผู้ขอเบิก', pe: 'PE', procurement: 'จัดซื้อ', accounting: 'บัญชี', pm: 'PM', admin: 'ผู้ดูแลระบบ' };

export const FLOWS: Record<Kind, Status[]> = {
  expense: ['ร่าง', 'รอ PE', 'รอ บัญชี', 'รอ PM', 'จ่ายแล้ว'],
  purchase: ['ร่าง', 'รอ PE', 'รอจัดซื้อ', 'รอ PM', 'อนุมัติแล้ว'],
  subcontract: ['ร่าง', 'รอ PE', 'รอ บัญชี', 'รอ PM', 'จ่ายแล้ว'],
};
export const STEP_LABELS: Record<Kind, string[]> = {
  expense: ['ผู้ขอเบิก', 'PE', 'บัญชี', 'PM', 'จ่ายแล้ว'],
  purchase: ['ผู้ขอเบิก', 'PE', 'จัดซื้อ', 'PM', 'อนุมัติแล้ว'],
  subcontract: ['ผู้ขอเบิก', 'PE', 'บัญชี', 'PM', 'จ่ายแล้ว'],
};
const APPROVER: Partial<Record<Status, Role>> = { 'รอ PE': 'pe', 'รอจัดซื้อ': 'procurement', 'รอ บัญชี': 'accounting', 'รอ PM': 'pm' };

/** Choices offered in the forms. Admins edit them on the master-data page; these are the starting values. */
export const DEFAULT_MASTER = {
  projects: [] as string[],
  materials: ['แผง 550W', 'Inverter Huawei 5kW', 'Inverter Huawei 100kW', 'แบตเตอรี่ Luna 5kWh', 'Rail + Clamp', 'สาย PV 4mm2', 'เบรกเกอร์ DC/AC', 'ตู้ Combiner'],
  contractors: ['ทีมติดตั้ง A งานติดตั้งแผง', 'ทีมไฟฟ้า B งานเดินสาย+ตู้ไฟ', 'ทีมหลังคา C งานโครงยึด'],
  boqTasks: ['ติดตั้งแผง (แผงละ)', 'ติดตั้ง Inverter (เครื่องละ)', 'เดินสาย PV (เมตรละ)', 'ติดตั้งโครงยึด (ชุดละ)'],
};
export type MasterKey = keyof typeof DEFAULT_MASTER;
/** usedProjects: names on documents already sent for approval, latest first. Kept apart so the admin's own list is not changed. */
export type Master = typeof DEFAULT_MASTER & { usedProjects: string[] };
export const MASTER_LABEL: Record<MasterKey, string> = { projects: 'สถานที่โครงการ', materials: 'วัสดุ', contractors: 'ผู้รับเหมา', boqTasks: 'งาน BOQ' };
export const masterInput = z.object({
  list: z.enum(['projects', 'materials', 'contractors', 'boqTasks']),
  items: z.array(z.string().trim().max(200, 'รายการยาวเกิน 200 ตัวอักษร')).max(500, 'ใส่ได้ไม่เกิน 500 รายการ').transform((l) => [...new Set(l.filter(Boolean))]),
});

export type ProjectChoice = { name: string; used: boolean };
const plain = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
/** Used projects first, then the rest of the admin's list. The same name typed with other spacing or capitals appears once, spelled the admin's way. */
export function projectChoices(m: Pick<Master, 'projects' | 'usedProjects'>): ProjectChoice[] {
  const official = new Map(m.projects.map((p) => [plain(p), p]));
  const out = new Map<string, ProjectChoice>();
  for (const [names, used] of [[m.usedProjects, true], [m.projects, false]] as const)
    for (const name of names) { const k = plain(name); if (k && !out.has(k)) out.set(k, { name: official.get(k) ?? name, used }); }
  return [...out.values()];
}
/** Every typed word must appear, in any order. Once a listed name is filled in, all are shown again so it can be swapped. */
export function findProjects(choices: ProjectChoice[], typed: string): ProjectChoice[] {
  const q = plain(typed);
  if (choices.some((c) => plain(c.name) === q)) return choices;
  return choices.filter((c) => q.split(' ').every((w) => plain(c.name).includes(w)));
}

export const money = (n: number) => n.toLocaleString('th-TH', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' บาท';
export const num = (v: unknown) => Number(String(v ?? '').replace(/[^0-9.]/g, '')) || 0;
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const vatOf = (n: number) => round2(n * 0.07);

type Who = { id: string; role: Role };
type DocState = { kind: Kind; status: Status; creatorId: string };

export const isDone = (s: Status) => s === 'จ่ายแล้ว' || s === 'อนุมัติแล้ว';
export const isPending = (s: Status) => s in APPROVER;
export const nextStatus = (d: Pick<DocState, 'kind' | 'status'>): Status | null => {
  const f = FLOWS[d.kind], i = f.indexOf(d.status);
  return i >= 0 && i < f.length - 1 ? f[i + 1] : null;
};
export const canApprove = (u: Who, d: DocState) => APPROVER[d.status] === u.role;
/** Once submitted, the content is what the approvers are signing: only the creator edits it, and only as a draft or after a rejection. */
export const canEdit = (u: Who, d: DocState) => d.creatorId === u.id && (d.status === 'ร่าง' || d.status === 'ตีกลับ');
/** Admins may remove any document, such as test entries: it goes to the trash and can be restored. Creators delete their own drafts for good. */
export const canDelete = (u: Who, d: DocState) => u.role === 'admin' || canEdit(u, d);

const text = (max: number) => z.string().trim().max(max, `ข้อความยาวเกิน ${max} ตัวอักษร`);
const amount = z.union([z.string(), z.number()]).transform(num).refine((n) => n <= 1_000_000_000, 'ตัวเลขสูงเกินไป');
const photo = z.string().max(300).default('');
const rows = <T extends z.ZodType>(row: T) => z.array(row).min(1, 'ต้องมีอย่างน้อย 1 บรรทัด').max(100, 'ใส่ได้ไม่เกิน 100 บรรทัด');
const common = { project: text(200), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'กรุณาเลือกวันที่'), note: text(1000).default('') };

export const docInput = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('expense'), ...common, expenseRows: rows(z.object({ desc: text(200), amount, photo, category: z.enum(['', ...CATEGORIES]).default('') })) }),
  z.object({
    kind: z.literal('purchase'), ...common, urgency: z.enum(URGENCIES), vendor: text(200).default(''), quote: amount,
    purchaseRows: rows(z.object({ name: text(200), unit: text(30), qty: amount, price: amount, photo })),
  }),
  z.object({
    kind: z.literal('subcontract'), ...common, contractor: text(200).min(1, 'กรุณาระบุ ผรม.'), installment: text(50), advance: amount,
    boqRows: rows(z.object({ task: text(200), contractQty: amount, actualQty: amount, price: amount, photo })),
  }),
]);
export type DocInput = z.output<typeof docInput>;

export const expenseTotal = (r: { amount: unknown }[]) => round2(r.reduce((s, x) => s + num(x.amount), 0));
/** Where a row differs from what the AI read on its receipt (kept on the row as aiAmount and aiCategory). Wording is not compared. */
export function receiptMismatch(r: Record<string, string>): { field: 'amount' | 'category'; label: string; typed: string; read: string }[] {
  if (!r.aiAmount) return [];
  return [
    ...(num(r.amount) !== num(r.aiAmount) ? [{ field: 'amount' as const, label: 'ยอดเงิน', typed: money(num(r.amount)), read: money(num(r.aiAmount)) }] : []),
    ...(r.category !== r.aiCategory ? [{ field: 'category' as const, label: 'หมวดหมู่', typed: r.category || NO_CATEGORY, read: r.aiCategory }] : []),
  ];
}
/** Expense rows added up per category, largest first. */
export function categoryTotals(rows: { amount: unknown; category?: unknown }[]) {
  const groups = Map.groupBy(rows.filter((r) => num(r.amount) > 0), (r) => String(r.category || NO_CATEGORY));
  return [...groups].map(([label, l]) => ({ label, count: l.length, total: expenseTotal(l) })).sort((a, b) => b.total - a.total);
}
export const purchaseTotal = (r: { qty: unknown; price: unknown }[]) => round2(r.reduce((s, x) => s + num(x.qty) * num(x.price), 0));
/** Subcontract payment: work done, minus 5% retention, minus the advance already paid. */
export function subcontractTotals(r: { actualQty: unknown; price: unknown }[], advance: unknown) {
  const work = round2(r.reduce((s, x) => s + num(x.actualQty) * num(x.price), 0));
  const retention = round2(work * 0.05);
  return { work, retention, net: Math.max(0, round2(work - retention - num(advance))) };
}

export const photosOf = (d: Record<string, any>): string[] =>
  [...(d.expenseRows || []), ...(d.purchaseRows || []), ...(d.boqRows || [])].map((x: { photo?: string }) => x.photo || '').filter(Boolean);

/** Title, one-line summary and payable amount, always worked out from the rows (never taken from the browser). */
export function summarize(d: DocInput): { title: string; detail: string; amount: number; error?: string } {
  const j = (parts: string[]) => parts.filter(Boolean).join(' • ');
  if (d.kind === 'expense') {
    const total = expenseTotal(d.expenseRows);
    return {
      title: 'เบิก ' + (d.expenseRows[0].desc || 'ค่าใช้จ่าย'), amount: total,
      detail: j([...d.expenseRows.map((r) => `${r.desc || 'ค่าใช้จ่าย'} ${money(r.amount)}`), d.note]),
      error: total > 0 ? undefined : 'กรุณากรอกยอดเงินอย่างน้อย 1 บรรทัด',
    };
  }
  if (d.kind === 'purchase') {
    const total = purchaseTotal(d.purchaseRows);
    return {
      title: 'สั่งซื้อ ' + (d.purchaseRows[0].name || 'วัสดุโซล่าเซลล์'), amount: total,
      detail: j([...d.purchaseRows.map((r) => `${r.name || 'วัสดุ'} ${r.qty} ${r.unit} x ${money(r.price)}`), `ต้องการใช้ ${d.date}`, d.note]),
      error: total > 0 ? undefined : 'กรุณากรอกจำนวนและราคาอย่างน้อย 1 รายการ',
    };
  }
  const t = subcontractTotals(d.boqRows, d.advance);
  return {
    title: 'ตัดงาน ' + d.contractor, amount: t.net,
    detail: j([...d.boqRows.map((r) => `${r.task || 'งาน'} ทำจริง ${r.actualQty} x ${money(r.price)}`), `ยอดงาน ${money(t.work)}`, d.installment, d.note]),
    error: t.work > 0 ? undefined : 'กรุณากรอกปริมาณทำจริงและราคาอย่างน้อย 1 งาน',
  };
}

export type HistoryEntry = { at: string; by: string; role: Role; action: 'ส่งอนุมัติ' | 'อนุมัติ' | 'ตีกลับ'; note?: string };
export type FormRow = { photo: string; [field: string]: string | number };
export type Doc = {
  id: string; updatedAt: string; createdAt: string;
  kind: Kind; docNo: string; status: Status; title: string; detail: string; amount: number;
  project: string; date: string; note: string;
  creatorId: string; creator: string; creatorRole: Role;
  rejectReason: string; history: HistoryEntry[];
  deletedAt?: string; deletedBy?: string; // only on documents in the trash
  urgency?: (typeof URGENCIES)[number]; vendor?: string; quote?: number;
  contractor?: string; installment?: string; advance?: number;
  expenseRows?: FormRow[]; purchaseRows?: FormRow[]; boqRows?: FormRow[];
};
/** Photos are kept 30 days from upload; the app starts reminding people to download them when 7 days are left. */
export const PHOTO_DAYS = 30, WARN_DAYS = 7, DAY = 86_400_000;
/** The upload time is the first part of the file name: photos/<user>/<milliseconds>-<random>.jpg */
export const photoTime = (path: string) => Number(/\/(\d{13})[-.][^/]*$/.exec(path)?.[1]) || 0;
export const photoDaysLeft = (path: string, now: number) => Math.ceil((photoTime(path) + PHOTO_DAYS * DAY - now) / DAY);

export type PhotoItem = { path: string; name: string; fileName: string; daysLeft: number; doc: Doc };
/** Photos of these documents that are still kept, soonest to be deleted first. */
export function listPhotos(docs: Doc[], now: number): PhotoItem[] {
  return docs.flatMap((doc) => [...(doc.expenseRows || []), ...(doc.purchaseRows || []), ...(doc.boqRows || [])].map((r, i) => {
    const name = String(r.desc || r.name || r.task || 'รูปแนบ');
    return { path: r.photo, name, doc, daysLeft: photoDaysLeft(r.photo, now), fileName: `${doc.docNo}_${i + 1}_${name.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 60)}.jpg` };
  })).filter((p) => p.path && p.daysLeft > 0).sort((a, b) => a.daysLeft - b.daysLeft || a.fileName.localeCompare(b.fileName));
}
export type PublicUser = { id: string; username: string; name: string; role: Role; active: boolean };

export const MIN_PASSWORD = 8;
export const userInput = z.object({
  username: z.string().trim().regex(/^[a-zA-Z0-9._-]{3,40}$/, 'Username ใช้ a-z, 0-9, . _ - ยาว 3-40 ตัวอักษร'),
  name: text(100).min(1, 'กรุณากรอกชื่อ'),
  role: z.enum(ROLES),
  active: z.boolean(),
  password: z.string().max(72, 'รหัสผ่านยาวเกินไป').refine((p) => !p || p.length >= MIN_PASSWORD, `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD} ตัวอักษร`),
});
