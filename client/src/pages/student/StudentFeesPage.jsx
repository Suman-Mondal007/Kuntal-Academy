import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Download, Wallet } from 'lucide-react';
import { Badge, Button, EmptyState, GlassCard, SkeletonCard, StatCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { generateFeeReceiptPdf } from '../../utils/feeReceiptPdf';

export default function StudentFeesPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ totalDue: 0, totalPaid: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentApi
      .listFees()
      .then((res) => {
        setRecords(res.data?.data?.records || []);
        setSummary(res.data?.data?.summary || { totalDue: 0, totalPaid: 0 });
      })
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load fee details.')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
          Fees &amp; Payments
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View your fee structure, pending dues, payment history, and printable receipts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Total Pending Due"
          value={summary.totalDue > 0 ? `₹${summary.totalDue.toLocaleString('en-IN')}` : 'All clear'}
          icon={Wallet}
          tone={summary.totalDue > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Total Paid"
          value={`₹${summary.totalPaid.toLocaleString('en-IN')}`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {loading ? (
        <SkeletonCard />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No fee invoices yet"
          description="Your tuition invoices and payment receipts will appear here."
        />
      ) : (
        <div className="space-y-4">
          {records.map((rec) => {
            const due = Math.max(0, (rec.amountDue || 0) - (rec.amountPaid || 0));
            const variant = rec.status === 'paid' ? 'approved' : rec.status === 'partial' ? 'pending' : 'rejected';

            return (
              <GlassCard key={rec._id} strong className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={variant} dot className="capitalize">
                        {rec.status}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        Due {new Date(rec.dueDate).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-slate-800">{rec.title}</h2>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-extrabold text-slate-800">
                      ₹{rec.amountPaid} / ₹{rec.amountDue}
                    </p>
                    <p className="text-xs font-semibold text-amber-600">
                      {due > 0 ? `Balance: ₹${due}` : 'Paid in full'}
                    </p>
                  </div>
                </div>

                {/* Fee Structure */}
                {rec.feeStructure?.length > 0 && (
                  <div className="rounded-2xl border border-white/80 bg-white/60 p-3.5 text-xs space-y-1.5">
                    {rec.feeStructure.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span>{item.label}</span>
                        <span className="font-semibold">₹{item.amount}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Payments & Receipts */}
                {rec.payments?.length > 0 && (
                  <div className="space-y-2 border-t border-slate-200/60 pt-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Payment Receipts
                    </p>
                    {rec.payments.map((p) => (
                      <div
                        key={p._id || p.receiptNumber}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/60 border border-emerald-100 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-emerald-900">
                            ₹{p.amount} &middot; {String(p.method).toUpperCase()}
                          </p>
                          <p className="text-emerald-800/80">
                            Receipt #{p.receiptNumber} &middot;{' '}
                            {new Date(p.paidAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          icon={Download}
                          onClick={() =>
                            generateFeeReceiptPdf({
                              record: rec,
                              payment: p,
                              studentName: user?.name,
                              studentClass: user?.class,
                            })
                          }
                        >
                          Receipt PDF
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
