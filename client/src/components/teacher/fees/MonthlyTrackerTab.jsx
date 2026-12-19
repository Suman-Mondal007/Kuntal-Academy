import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  RefreshCw,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  Select,
  SkeletonCard,
  StatCard,
} from '../../ui';
import ClassFilter from '../../common/ClassFilter';
import { teacherApi } from '../../../services/teacherApi';
import { getErrorMessage } from '../../../services/api';

function getCurrentMonthKey() {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
}

const STATUS_BADGE = {
  paid: { variant: 'approved', label: 'Paid' },
  pending_verification: { variant: 'primary', label: 'Pending Verif.' },
  partial: { variant: 'pending', label: 'Partial' },
  rejected: { variant: 'rejected', label: 'Rejected' },
  unpaid: { variant: 'rejected', label: 'Unpaid' },
};

export default function MonthlyTrackerTab() {
  const [month, setMonth] = useState(getCurrentMonthKey);
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({
    collected: 0,
    pendingAmount: 0,
    unpaidCount: 0,
    paidCount: 0,
    pendingVerifCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reminding, setReminding] = useState(false);

  // Mark paid/unpaid modal
  const [actionTarget, setActionTarget] = useState(null);
  const [actionStatus, setActionStatus] = useState('paid');
  const [actionMode, setActionMode] = useState('cash');
  const [actionRemark, setActionRemark] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.getTeacherMonthlyFees({
        month,
        class: classFilter,
        status: statusFilter,
      });
      const d = res.data?.data || {};
      setRows(d.rows || []);
      setTotals(
        d.totals || {
          collected: 0,
          pendingAmount: 0,
          unpaidCount: 0,
          paidCount: 0,
          pendingVerifCount: 0,
        }
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load monthly fee tracker.'));
    } finally {
      setLoading(false);
    }
  }, [month, classFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        (r.student?.name || '').toLowerCase().includes(q) ||
        (r.student?.mobile || '').includes(q)
    );
  }, [rows, search]);

  const chartData = useMemo(() => {
    const map = new Map();
    for (const r of rows) {
      const key = `Class ${r.class}`;
      const entry = map.get(key) || { name: key, collected: 0, pending: 0 };
      entry.collected += r.paidAmount || 0;
      entry.pending += Math.max(0, (r.amount || 0) - (r.paidAmount || 0));
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => {
      const ca = Number(a.name.replace('Class ', ''));
      const cb = Number(b.name.replace('Class ', ''));
      return ca - cb;
    });
  }, [rows]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await teacherApi.generateMonthlyFees({ month });
      toast.success(res.data?.message || 'Monthly fees generated!');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate monthly fees.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleRemindAllUnpaid = async () => {
    setReminding(true);
    try {
      const res = await teacherApi.sendMonthlyFeeReminders({
        month,
        class: classFilter !== 'all' ? classFilter : undefined,
        sendEmail: false,
      });
      toast.success(res.data?.message || 'Reminders sent to unpaid students.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send reminders.'));
    } finally {
      setReminding(false);
    }
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!actionTarget) return;
    setSavingAction(true);
    try {
      const res = await teacherApi.updateMonthlyFeeStatus(actionTarget._id, {
        status: actionStatus,
        paymentMode: actionStatus === 'paid' ? actionMode : '',
        remark: actionRemark.trim(),
      });
      toast.success(res.data?.message || 'Fee status updated.');
      setActionTarget(null);
      setActionRemark('');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update status.'));
    } finally {
      setSavingAction(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Totals */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Collected"
          value={`₹${totals.collected.toLocaleString('en-IN')}`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending Amount"
          value={`₹${totals.pendingAmount.toLocaleString('en-IN')}`}
          icon={Wallet}
          tone="amber"
        />
        <StatCard
          label="Paid Students"
          value={totals.paidCount}
          icon={IndianRupee}
          tone="blue"
        />
        <StatCard
          label="Unpaid / Rejected"
          value={totals.unpaidCount}
          icon={Clock}
          tone="rose"
        />
      </div>

      {/* Actions & Filters */}
      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white/80 px-3 text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
            />
            <Button
              size="sm"
              icon={Sparkles}
              loading={generating}
              onClick={handleGenerate}
            >
              Generate Fees
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={Bell}
              loading={reminding}
              onClick={handleRemindAllUnpaid}
            >
              Remind Unpaid
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={teacherApi.exportMonthlyFeesCsvUrl({ month, class: classFilter })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white/80 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-white/15 dark:bg-white/5 dark:text-blue-300"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/70 text-slate-600 hover:bg-blue-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <ClassFilter value={classFilter} onChange={setClassFilter} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              icon={Search}
              placeholder="Search student by name or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            placeholder=""
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'paid', label: 'Paid' },
              { value: 'pending_verification', label: 'Pending Verification' },
              { value: 'unpaid', label: 'Unpaid' },
              { value: 'partial', label: 'Partial' },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />
        </div>
      </GlassCard>

      {/* Class-wise Chart */}
      {chartData.length > 0 && (
        <GlassCard strong rounded="3xl" padding="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            Class-wise Collection vs Pending ({month})
          </h3>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="collected" name="Collected (₹)" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Pending (₹)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      )}

      {/* List / Table */}
      {loading ? (
        <SkeletonCard />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No monthly fee rows found"
          description="Click 'Generate Fees' to create this month's fee rows for all approved students."
          action={
            <Button icon={Sparkles} loading={generating} onClick={handleGenerate}>
              Generate This Month&rsquo;s Fees
            </Button>
          }
        />
      ) : (
        <GlassCard strong padding="p-0" className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/70 bg-blue-50/60 text-xs uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Mode / Receipt</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/10">
                {filteredRows.map((r) => {
                  const badge = STATUS_BADGE[r.status] || STATUS_BADGE.unpaid;
                  return (
                    <tr key={r._id} className="hover:bg-blue-50/30 dark:hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            src={r.student?.photo?.url || r.student?.profilePhotoUrl}
                            name={r.student?.name}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {r.student?.name || 'Student'}
                            </p>
                            <p className="text-xs text-slate-500">{r.student?.mobile}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">Class {r.class}</td>
                      <td className="px-4 py-3 font-semibold">
                        ₹{r.paidAmount || 0} / ₹{r.amount || 0}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={badge.variant} dot>{badge.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {r.paymentMode ? r.paymentMode.toUpperCase() : '—'}
                        {r.receiptNo && <div className="font-mono text-[11px]">{r.receiptNo}</div>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status !== 'paid' ? (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => {
                              setActionTarget(r);
                              setActionStatus('paid');
                              setActionMode('cash');
                              setActionRemark('');
                            }}
                          >
                            Mark Paid
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setActionTarget(r);
                              setActionStatus('unpaid');
                              setActionRemark('');
                            }}
                          >
                            Mark Unpaid
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-200/60 md:hidden dark:divide-white/10">
            {filteredRows.map((r) => {
              const badge = STATUS_BADGE[r.status] || STATUS_BADGE.unpaid;
              return (
                <div key={r._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        src={r.student?.photo?.url || r.student?.profilePhotoUrl}
                        name={r.student?.name}
                        size="sm"
                      />
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          {r.student?.name || 'Student'}
                        </p>
                        <p className="text-xs text-slate-500">
                          Class {r.class} · ₹{r.paidAmount || 0} / ₹{r.amount || 0}
                        </p>
                      </div>
                    </div>
                    <Badge variant={badge.variant} dot>{badge.label}</Badge>
                  </div>
                  <div className="flex justify-end">
                    {r.status !== 'paid' ? (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => {
                          setActionTarget(r);
                          setActionStatus('paid');
                          setActionMode('cash');
                          setActionRemark('');
                        }}
                      >
                        Mark Paid
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setActionTarget(r);
                          setActionStatus('unpaid');
                          setActionRemark('');
                        }}
                      >
                        Mark Unpaid
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Mark Paid / Unpaid Modal */}
      <Modal
        isOpen={Boolean(actionTarget)}
        onClose={() => !savingAction && setActionTarget(null)}
        title={actionStatus === 'paid' ? 'Mark Fee as Paid' : 'Mark Fee as Unpaid'}
        subtitle={`${actionTarget?.student?.name || ''} · ${month}`}
        size="sm"
      >
        <form onSubmit={handleSaveStatus} className="space-y-4">
          {actionStatus === 'paid' && (
            <Select
              label="Payment Mode"
              value={actionMode}
              onChange={(e) => setActionMode(e.target.value)}
              options={[
                { value: 'cash', label: 'Cash' },
                { value: 'upi', label: 'UPI' },
                { value: 'other', label: 'Other' },
              ]}
            />
          )}
          <Input
            label="Remark (optional)"
            placeholder={actionStatus === 'paid' ? 'e.g., Received in class' : 'e.g., Correction'}
            value={actionRemark}
            onChange={(e) => setActionRemark(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={actionStatus === 'paid' ? 'success' : 'danger'}
              loading={savingAction}
            >
              Confirm
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
