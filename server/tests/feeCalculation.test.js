import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allocatePaymentOldestFirst,
  computeRunningBalance,
  monthsBetweenInclusive,
} from '../src/services/feeCalculationService.js';

test('monthsBetweenInclusive returns exact inclusive range', () => {
  assert.deepEqual(monthsBetweenInclusive('2026-10', '2026-12'), [
    '2026-10',
    '2026-11',
    '2026-12',
  ]);
  assert.deepEqual(monthsBetweenInclusive('2026-11', '2027-02'), [
    '2026-11',
    '2026-12',
    '2027-01',
    '2027-02',
  ]);
  assert.deepEqual(monthsBetweenInclusive('2026-12', '2026-10'), []);
});

test('carry-forward: unpaid Oct 500 + Nov 500 = totalPayable 1000', () => {
  const rows = [
    { month: '2026-10', amount: 500, paidAmount: 0 },
    { month: '2026-11', amount: 500, paidAmount: 0 },
  ];
  const bal = computeRunningBalance(rows, '2026-11', '2026-10');
  assert.equal(bal.previousDue, 500);
  assert.equal(bal.currentMonthFee, 500);
  assert.equal(bal.totalPayable, 1000);
  assert.equal(bal.paidTotal, 0);
});

test('partial payment reduces carry-forward and ignores months before billingStartMonth', () => {
  const rows = [
    { month: '2026-09', amount: 500, paidAmount: 0 }, // before billing start
    { month: '2026-10', amount: 500, paidAmount: 300 }, // partial
    { month: '2026-11', amount: 500, paidAmount: 0 },
  ];
  const bal = computeRunningBalance(rows, '2026-11', '2026-10');
  assert.equal(bal.previousDue, 200);
  assert.equal(bal.currentMonthFee, 500);
  assert.equal(bal.totalPayable, 700);
  assert.equal(bal.paidTotal, 300);
});

test('allocatePaymentOldestFirst settles Oct fully and leaves Nov unpaid on 500 payment', () => {
  const rows = [
    { _id: 'nov', month: '2026-11', amount: 500, paidAmount: 0 },
    { _id: 'oct', month: '2026-10', amount: 500, paidAmount: 0 },
  ];
  const { allocations, unallocated } = allocatePaymentOldestFirst(rows, 500);
  assert.equal(unallocated, 0);
  assert.equal(allocations.length, 1);
  assert.equal(allocations[0].month, '2026-10');
  assert.equal(allocations[0].status, 'paid');
  assert.equal(allocations[0].nextPaid, 500);
});

test('allocatePaymentOldestFirst handles partial payment on oldest month', () => {
  const rows = [
    { _id: 'oct', month: '2026-10', amount: 500, paidAmount: 0 },
    { _id: 'nov', month: '2026-11', amount: 500, paidAmount: 0 },
  ];
  const { allocations, unallocated } = allocatePaymentOldestFirst(rows, 700);
  assert.equal(unallocated, 0);
  assert.equal(allocations.length, 2);
  assert.equal(allocations[0].month, '2026-10');
  assert.equal(allocations[0].status, 'paid');
  assert.equal(allocations[1].month, '2026-11');
  assert.equal(allocations[1].status, 'partial');
  assert.equal(allocations[1].nextPaid, 200);
  assert.equal(allocations[1].remainingAfter, 300);
});
