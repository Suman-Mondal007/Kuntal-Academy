import { Student } from '../models/Student.js';
import { monthKeyFromDate } from '../services/feeCalculationService.js';

/**
 * Idempotent one-time helper that backfills Student.billingStartMonth
 * from approvedAt (or createdAt) for approved students who don't have one yet.
 * Never deletes data or alters existing MonthlyFee rows.
 */
export async function backfillBillingStartMonth() {
  const missing = await Student.find({
    status: 'approved',
    $or: [{ billingStartMonth: { $exists: false } }, { billingStartMonth: '' }, { billingStartMonth: null }],
  }).select('_id approvedAt createdAt');

  if (missing.length === 0) return { updated: 0 };

  let updated = 0;
  for (const stu of missing) {
    const startMonth = monthKeyFromDate(stu.approvedAt || stu.createdAt || new Date());
    await Student.updateOne(
      { _id: stu._id },
      { $set: { billingStartMonth: startMonth } }
    );
    updated += 1;
  }
  console.log(`[migration] Backfilled billingStartMonth for ${updated} approved student(s).`);
  return { updated };
}
