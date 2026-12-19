/**
 * Pure calculation helpers for per-student billing & carry-forward dues.
 * Kept framework-free so they can be easily unit-tested with node:test.
 */

export function monthKeyFromDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(new Date());
  }
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

/**
 * Returns every YYYY-MM from startMonth up to endMonth inclusive.
 * Returns [] if startMonth > endMonth.
 */
export function monthsBetweenInclusive(startMonth, endMonth) {
  if (!/^\d{4}-\d{2}$/.test(startMonth || '') || !/^\d{4}-\d{2}$/.test(endMonth || '')) {
    return [];
  }
  if (startMonth > endMonth) return [];

  const [sy, sm] = startMonth.split('-').map(Number);
  const [ey, em] = endMonth.split('-').map(Number);
  const result = [];
  let y = sy;
  let m = sm;

  while (y < ey || (y === ey && m <= em)) {
    result.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (result.length > 120) break; // safety cap (10 years)
  }
  return result;
}

/**
 * Computes the running balance for a student based on MonthlyFee rows.
 * Only considers rows from billingStartMonth onward (if provided) and <= currentMonth.
 */
export function computeRunningBalance(rows = [], currentMonth, billingStartMonth = '') {
  let previousDue = 0;
  let currentMonthFee = 0;
  let paidTotal = 0;

  for (const row of rows) {
    if (billingStartMonth && row.month < billingStartMonth) continue;
    const amount = Number(row.amount || 0);
    const paid = Number(row.paidAmount || 0);
    const remaining = Math.max(0, amount - paid);

    paidTotal += paid;

    if (row.month < currentMonth) {
      previousDue += remaining;
    } else if (row.month === currentMonth) {
      currentMonthFee += remaining;
    }
  }

  return {
    previousDue,
    currentMonthFee,
    totalPayable: previousDue + currentMonthFee,
    paidTotal,
  };
}

/**
 * Allocates a payment amount across unpaid/partial fee rows, oldest month first.
 * Does not mutate input objects.
 */
export function allocatePaymentOldestFirst(rows = [], paymentAmount = 0) {
  const sorted = [...rows].sort((a, b) => String(a.month).localeCompare(String(b.month)));
  let pool = Math.max(0, Number(paymentAmount || 0));
  const allocations = [];

  for (const row of sorted) {
    if (pool <= 0) break;
    const amount = Number(row.amount || 0);
    const prevPaid = Number(row.paidAmount || 0);
    const remaining = Math.max(0, amount - prevPaid);
    if (remaining <= 0) continue;

    const added = Math.min(pool, remaining);
    pool -= added;
    const nextPaid = prevPaid + added;
    const status = nextPaid >= amount ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';

    allocations.push({
      _id: row._id,
      month: row.month,
      prevPaid,
      added,
      nextPaid,
      remainingAfter: Math.max(0, amount - nextPaid),
      status,
    });
  }

  return { allocations, unallocated: pool };
}
