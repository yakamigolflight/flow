import { expect, test } from 'bun:test';
import { canApprove, canDelete, canEdit, categoryTotals, DAY, type Doc, docInput, listPhotos, nextStatus, photoDaysLeft, receiptMismatch, num, subcontractTotals, summarize, findProjects, projectChoices } from './flow';

test('subcontract: 5% retention and advance come off the work done, never below zero', () => {
  const rows = [{ actualQty: '60', price: '1,200' }, { actualQty: 40, price: 850 }];
  expect(subcontractTotals(rows, '5000')).toEqual({ work: 106000, retention: 5300, net: 95700 });
  expect(subcontractTotals(rows, 999999).net).toBe(0);
});
test('amount is worked out from the rows, whatever the browser sends', () => {
  const d = docInput.parse({ kind: 'expense', project: '', date: '2026-12-26', amount: 1, expenseRows: [{ desc: 'น้ำมัน', amount: '1,250.50' }, { desc: '', amount: '0.1' }] });
  expect(summarize(d).amount).toBe(1250.6);
  expect(summarize({ ...d, expenseRows: [{ desc: '', amount: 0, photo: '' }] } as typeof d).error).toBeTruthy();
});
test('num ignores separators and junk', () => { expect([num('1,250.5'), num('abc'), num('1.2.3'), num(undefined)]).toEqual([1250.5, 0, 0, 0]); });
test('each step goes to the right role', () => {
  expect(nextStatus({ kind: 'purchase', status: 'รอ PE' })).toBe('รอจัดซื้อ');
  expect(nextStatus({ kind: 'expense', status: 'รอ PM' })).toBe('จ่ายแล้ว');
  expect(nextStatus({ kind: 'expense', status: 'จ่ายแล้ว' })).toBeNull();
  expect(nextStatus({ kind: 'expense', status: 'ตีกลับ' })).toBeNull();
  const d = { kind: 'expense', status: 'รอ บัญชี', creatorId: 'u1' } as const;
  expect(canApprove({ id: 'x', role: 'accounting' }, d)).toBe(true);
  expect(canApprove({ id: 'x', role: 'pm' }, d)).toBe(false);
});
test('submitted documents are locked for the creator; finished ones for everyone', () => {
  const me = { id: 'u1', role: 'requester' } as const, admin = { id: 'a', role: 'admin' } as const;
  const at = (status: any) => ({ kind: 'expense', status, creatorId: 'u1' }) as const;
  expect([canEdit(me, at('ร่าง')), canEdit(me, at('ตีกลับ')), canEdit(me, at('รอ PE')), canEdit(admin, at('ร่าง'))]).toEqual([true, true, false, false]);
  expect([canDelete(admin, at('รอ PM')), canDelete(admin, at('จ่ายแล้ว')), canDelete(me, at('ร่าง')), canDelete(me, at('จ่ายแล้ว'))]).toEqual([true, true, true, false]);
});
test('photos: 30 days from the time in the file name; expired ones are not listed', () => {
  const now = 1_800_000_000_000, at = (days: number) => `photos/u1/${now - days * DAY}-abc.jpg`;
  expect([at(0), at(23), at(29.5), at(30), at(31)].map((p) => photoDaysLeft(p, now))).toEqual([30, 7, 1, 0, -1]);
  expect(photoDaysLeft('photos/u1/x.jpg', now)).toBeLessThan(0);
  const doc = { docNo: 'EXP-001', expenseRows: [{ desc: 'a/b c', photo: at(2) }, { desc: 'old', photo: at(40) }, { desc: 'soon', photo: at(25) }, { desc: 'none', photo: '' }] } as unknown as Doc;
  expect(listPhotos([doc], now).map((p) => [p.fileName, p.daysLeft])).toEqual([['EXP-001_3_soon.jpg', 5], ['EXP-001_1_a-b-c.jpg', 28]]);
});
test('categories add up per receipt row, largest first; older rows without one are kept apart', () => {
  const rows = [{ amount: 100, category: 'ที่พัก' }, { amount: '1,250.50', category: 'น้ำมัน/เดินทาง' }, { amount: 49.5, category: 'น้ำมัน/เดินทาง' }, { amount: 20 }, { amount: 0, category: 'ขนส่ง' }];
  expect(categoryTotals(rows)).toEqual([{ label: 'น้ำมัน/เดินทาง', count: 2, total: 1300 }, { label: 'ที่พัก', count: 1, total: 100 }, { label: 'ยังไม่ระบุหมวด', count: 1, total: 20 }]);
  const row = (category: string) => docInput.safeParse({ kind: 'expense', project: '', date: '2026-12-26', expenseRows: [{ desc: 'x', amount: 1, category }] }).success;
  expect([row('ที่พัก'), row(''), row('มั่ว')]).toEqual([true, true, false]);
});
test('a row is compared with its receipt by amount and category', () => {
  const row = { amount: '1,250.50', category: 'ที่พัก', aiAmount: '1250.5', aiCategory: 'ที่พัก' };
  const fields = (r: Record<string, string>) => receiptMismatch(r).map((m) => m.field);
  expect([fields(row), fields({ ...row, amount: '300' }), fields({ ...row, category: 'ขนส่ง', amount: '' }), fields({ amount: '300', category: '' })]).toEqual([[], ['amount'], ['amount', 'category'], []]);
});
test('projects: used before first, one entry per name, found by any word', () => {
  const all = projectChoices({ projects: ['โรงงาน ABC ชลบุรี', 'บ้านคุณสมชาย บางนา'], usedProjects: ['วัดใหม่', 'โรงงาน  abc ชลบุรี', 'วัดใหม่ '] });
  expect(all).toEqual([{ name: 'วัดใหม่', used: true }, { name: 'โรงงาน ABC ชลบุรี', used: true }, { name: 'บ้านคุณสมชาย บางนา', used: false }]);
  const find = (q: string) => findProjects(all, q).map((c) => all.indexOf(c));
  expect([find(''), find('ชลบุรี abc'), find('บางนา'), find('ไม่มี'), find('วัดใหม่')]).toEqual([[0, 1, 2], [1], [2], [], [0, 1, 2]]);
});
