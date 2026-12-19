import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CalendarDays,
  Download,
  IndianRupee,
  Plus,
  QrCode,
  Receipt,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  Select,
  SkeletonCard,
} from '../../components/ui';
import ClassFilter from '../../components/common/ClassFilter';
import MonthlyTrackerTab from '../../components/teacher/fees/MonthlyTrackerTab';
import VerificationsTab from '../../components/teacher/fees/VerificationsTab';
import PaymentSettingsTab from '../../components/teacher/fees/PaymentSettingsTab';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';
import { generateFeeReceiptPdf } from '../../utils/feeReceiptPdf';

export default function TeacherFeesPage() {
  const [activeTab, setActiveTab] = useState('tracker');
  const [pendingProofCount, setPendingProofCount] = useState(0);

  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create invoice modal
  const [createOpen, setCreateOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [feeItems, setFeeItems] = useState([{ label: 'Monthly Tuition Fee', amount: '1200' }]);
  const [saving, setSaving] = useState(false);

  // Payment modal
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('upi');
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');
  const [paying, setPaying] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [feeRes, stuRes, proofsRes] = await Promise.all([
        teacherApi.listFees(),
        teacherApi.listStudents({ status: 'approved', limit: 100 }),
        teacherApi.listPaymentProofs({ status: 'pending' }).catch(() => null),
      ]);
      setRecords(feeRes.data?.data?.records || []);
      setStudents(stuRes.data?.data?.students || []);
      if (proofsRes?.data?.data?.pendingCount != null) {
        setPendingProofCount(proofsRes.data.data.pendingCount);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load fee records.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (classFilter !== 'all' && String(r.class) !== classFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [records, classFilter, statusFilter]);

  const monthlyChartData = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      for (const p of r.payments || []) {
        const key = new Date(p.paidAt).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        map.set(key, (map.get(key) || 0) + Number(p.amount || 0));
      }
    }
    return Array.from(map.entries()).map(([month, collected]) => ({ month, collected }));
  }, [records]);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!studentId || !title.trim()) return toast.error('Select student and enter invoice title.');
    const cleaned = feeItems
      .filter((i) => i.label.trim())
      .map((i) => ({ label: i.label.trim(), amount: Number(i.amount) || 0 }));
    if (cleaned.length === 0) return toast.error('Add at least one fee item.');

    setSaving(true);
    try {
      await teacherApi.createFeeRecord({
        studentId,
        title: title.trim(),
        dueDate,
        feeStructure: cleaned,
      });
      toast.success('Fee invoice created!');
      setCreateOpen(false);
      setTitle('');
      setFeeItems([{ label: 'Monthly Tuition Fee', amount: '1200' }]);
      fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create invoice.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await teacherApi.recordFeePayment(payTarget._id, {
        amount: Number(payAmount),
        method: payMethod,
        referenceId: payRef.trim(),
        note: payNote.trim(),
      });
      toast.success(res.data?.message || 'Payment recorded!');
      setPayTarget(null);
      setPayAmount('');
      setPayRef('');
      setPayNote('');
      fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not record payment.'));
    } finally {
      setPaying(false);
    }
  };

  const handleSendReminder = async (record) => {
    try {
      const res = await teacherApi.sendFeeReminder(record._id);
      toast.success(res.data?.message || 'Reminder sent!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not send reminder.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteFeeRecord(deleteTarget._id);
      toast.success('Fee record deleted.');
      setDeleteTarget(null);
      fetchAll();
    } finally {
      setDeleting(false);
    }
  };

  const TABS = [
    { id: 'tracker', label: 'Month-wise Tracker', icon: CalendarDays },
    { id: 'verifications', label: 'Verifications', icon: ShieldCheck, badge: pendingProofCount },
    { id: 'settings', label: 'Payment Settings', icon: QrCode },
    { id: 'legacy', label: 'Invoices (Legacy)', icon: Receipt },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 dark:text-slate-100 sm:text-3xl">
            Fees &amp; Payments
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track monthly fees, verify UPI payment screenshots, manage QR/UPI settings, and download receipts.
          </p>
        </div>
        {activeTab === 'legacy' && (
          <Button icon={Plus} onClick={() => setCreateOpen(true)}>
            Create Invoice
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20'
                  : 'border border-white/70 bg-white/60 text-slate-700 hover:bg-blue-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'tracker' && <MonthlyTrackerTab />}
      {activeTab === 'verifications' && (
        <VerificationsTab onPendingCountChange={setPendingProofCount} />
      )}
      {activeTab === 'settings' && <PaymentSettingsTab />}

      {activeTab === 'legacy' && (
        <>
          {/* Monthly Collection Summary Chart */}
      {monthlyChartData.length > 0 && (
        <GlassCard strong rounded="3xl" padding="p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-800 mb-3">Monthly Fee Collection (₹)</h2>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="collected" name="Collected (₹)" fill="#10B981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      )}

      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <ClassFilter value={classFilter} onChange={setClassFilter} />
          <div className="w-full sm:w-44">
            <Select
              placeholder=""
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'pending', label: 'Pending' },
                { value: 'partial', label: 'Partial' },
                { value: 'paid', label: 'Paid' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonCard />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No fee invoices found"
            description="Create a monthly or term invoice for students to begin tracking payments."
            action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>Create First Invoice</Button>}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((rec) => {
              const due = Math.max(0, (rec.amountDue || 0) - (rec.amountPaid || 0));
              const variant = rec.status === 'paid' ? 'approved' : rec.status === 'partial' ? 'pending' : 'rejected';
              return (
                <GlassCard key={rec._id} padding="p-4" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary">Class {rec.class}</Badge>
                        <Badge variant={variant} dot className="capitalize">{rec.status}</Badge>
                      </div>
                      <h3 className="mt-1.5 font-bold text-slate-800">
                        {rec.title} — {rec.student?.name || 'Student'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Due date: {new Date(rec.dueDate).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-extrabold text-slate-800">
                        ₹{rec.amountPaid} / ₹{rec.amountDue}
                      </p>
                      <p className="text-xs font-semibold text-amber-600">
                        {due > 0 ? `Pending: ₹${due}` : 'Fully paid'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-3">
                    <div className="flex flex-wrap gap-2">
                      {due > 0 && (
                        <>
                          <Button
                            size="sm"
                            variant="success"
                            icon={IndianRupee}
                            onClick={() => {
                              setPayTarget(rec);
                              setPayAmount(String(due));
                            }}
                          >
                            Record Payment
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            icon={Bell}
                            onClick={() => handleSendReminder(rec)}
                          >
                            Send Reminder
                          </Button>
                        </>
                      )}
                      {rec.payments?.length > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Download}
                          onClick={() =>
                            generateFeeReceiptPdf({
                              record: rec,
                              payment: rec.payments[rec.payments.length - 1],
                            })
                          }
                        >
                          Latest Receipt
                        </Button>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      className="text-rose-600"
                      onClick={() => setDeleteTarget(rec)}
                    />
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </GlassCard>
        </>
      )}

      {/* Create Invoice Modal */}
      <Modal isOpen={createOpen} onClose={() => !saving && setCreateOpen(false)} title="Create Fee Invoice" size="lg">
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <Select
            label="Student"
            required
            placeholder="Select approved student"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            options={students.map((s) => ({ value: s._id, label: `${s.name} (Class ${s.class})` }))}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Invoice Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., December 2026 Tuition" />
            <Input label="Due Date" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700">Fee Components</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={Plus}
                onClick={() => setFeeItems((p) => [...p, { label: '', amount: '' }])}
              >
                Add Item
              </Button>
            </div>
            {feeItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-7">
                  <Input
                    placeholder="Component (e.g., Tuition)"
                    value={item.label}
                    onChange={(e) =>
                      setFeeItems((p) => p.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))
                    }
                  />
                </div>
                <div className="col-span-4">
                  <Input
                    type="number"
                    placeholder="Amount"
                    value={item.amount}
                    onChange={(e) =>
                      setFeeItems((p) => p.map((it, i) => (i === idx ? { ...it, amount: e.target.value } : it)))
                    }
                  />
                </div>
                <div className="col-span-1 text-right">
                  {feeItems.length > 1 && (
                    <button type="button" onClick={() => setFeeItems((p) => p.filter((_, i) => i !== idx))} className="text-rose-600 text-xs font-bold">
                      X
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Invoice</Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={Boolean(payTarget)}
        onClose={() => !paying && setPayTarget(null)}
        title={`Record Payment — ${payTarget?.student?.name || ''}`}
        subtitle={payTarget?.title || ''}
        size="sm"
      >
        <form onSubmit={handleRecordPayment} className="space-y-3.5">
          <Input label="Amount (₹)" type="number" required min="1" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          <Select
            label="Payment Method"
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value)}
            options={[
              { value: 'cash', label: 'Cash' },
              { value: 'upi', label: 'UPI' },
              { value: 'online', label: 'Online' },
              { value: 'bank_transfer', label: 'Bank Transfer' },
            ]}
          />
          <Input label="Reference ID (optional)" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
          <Input label="Note (optional)" value={payNote} onChange={(e) => setPayNote(e.target.value)} />
          <Button type="submit" fullWidth loading={paying}>
            Confirm Payment &amp; Generate Receipt
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="danger"
        title="Delete fee invoice?"
        description="This permanently removes the invoice and its payment history."
        confirmLabel="Delete"
      />
    </div>
  );
}
