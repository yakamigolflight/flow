import { expect, test } from 'bun:test';
import { canApprove, canDelete, canEdit, docInput, nextStatus, num, subcontractTotals, summarize } from './flow';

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
  expect([canDelete(admin, at('รอ PM')), canDelete(admin, at('จ่ายแล้ว'))]).toEqual([true, false]);
});
