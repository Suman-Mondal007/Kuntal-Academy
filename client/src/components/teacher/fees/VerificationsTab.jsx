import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Eye,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  SkeletonCard,
  Textarea,
} from '../../ui';
import { teacherApi } from '../../../services/teacherApi';
import { getErrorMessage } from '../../../services/api';
import { getMediaUrl, optimizedUrl } from '../../../utils/cloudinaryUrl';

function formatMonthLabel(monthKey) {
  if (!monthKey) return '';
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export default function VerificationsTab({ onPendingCountChange }) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [proofs, setProofs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkApproving, setBulkApproving] = useState(false);

  // Lightbox
  const [lightboxUrl, setLightboxUrl] = useState(null);

  // Approve modal (allows partial amount adjustment)
  const [approveTarget, setApproveTarget] = useState(null);
  const [approvedAmount, setApprovedAmount] = useState('');
  const [approveRemark, setApproveRemark] = useState('');
  const [approving, setApproving] = useState(false);

  // Reject modal (requires reason)
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const loadProofs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.listPaymentProofs({ status: statusFilter });
      const data = res.data?.data || {};
      setProofs(data.proofs || []);
      setSelectedIds([]);
      if (typeof onPendingCountChange === 'function' && typeof data.pendingCount === 'number') {
        onPendingCountChange(data.pendingCount);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load payment proofs.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onPendingCountChange]);

  useEffect(() => {
    loadProofs();
  }, [loadProofs]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    setBulkApproving(true);
    try {
      const res = await teacherApi.bulkApprovePaymentProofs(selectedIds);
      toast.success(res.data?.message || 'Selected proofs approved.');
      loadProofs();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Bulk approve failed.'));
    } finally {
      setBulkApproving(false);
    }
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setApproving(true);
    try {
      const amt = Number(approvedAmount);
      const res = await teacherApi.approvePaymentProof(approveTarget._id, {
        approvedAmount: amt > 0 ? amt : undefined,
        remark: approveRemark.trim(),
      });
      toast.success(res.data?.message || 'Payment proof approved!');
      setApproveTarget(null);
      loadProofs();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not approve proof.'));
    } finally {
      setApproving(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      toast.error('Please enter a valid rejection reason (min 3 characters).');
      return;
    }
    setRejecting(true);
    try {
      const res = await teacherApi.rejectPaymentProof(rejectTarget._id, {
        reason: rejectReason.trim(),
      });
      toast.success(res.data?.message || 'Payment proof rejected.');
      setRejectTarget(null);
      setRejectReason('');
      loadProofs();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reject proof.'));
    } finally {
      setRejecting(false);
    }
  };

  const pendingInList = proofs.filter((p) => p.status === 'pending');

  return (
    <div className="space-y-4">
      <GlassCard strong padding="p-4" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white/70 text-slate-600 hover:bg-blue-50 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {statusFilter === 'pending' && selectedIds.length > 0 && (
          <Button
            size="sm"
            variant="success"
            icon={CheckCircle2}
            loading={bulkApproving}
            onClick={handleBulkApprove}
          >
            Approve Selected ({selectedIds.length})
          </Button>
        )}
      </GlassCard>

      {loading ? (
        <SkeletonCard />
      ) : proofs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={statusFilter === 'pending' ? 'No pending verifications' : 'No proofs found'}
          description="Student UPI screenshot proofs will appear here for review."
        />
      ) : (
        <div className="space-y-3">
          {statusFilter === 'pending' && pendingInList.length > 1 && (
            <label className="inline-flex cursor-pointer items-center gap-2 px-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-blue-600"
                checked={selectedIds.length === pendingInList.length}
                onChange={(e) =>
                  setSelectedIds(e.target.checked ? pendingInList.map((p) => p._id) : [])
                }
              />
              Select all pending ({pendingInList.length})
            </label>
          )}

          {proofs.map((proof) => {
            const rawUrl = getMediaUrl(proof.screenshot?.url);
            const thumbUrl = optimizedUrl(rawUrl, { w: 200, h: 200, crop: 'fill' }) || rawUrl;
            const badgeVariant =
              proof.status === 'approved'
                ? 'approved'
                : proof.status === 'rejected'
                ? 'rejected'
                : 'pending';

            return (
              <GlassCard key={proof._id} strong padding="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    {proof.status === 'pending' && (
                      <input
                        type="checkbox"
                        className="mt-2 h-4 w-4 rounded accent-blue-600"
                        checked={selectedIds.includes(proof._id)}
                        onChange={() => toggleSelect(proof._id)}
                      />
                    )}
                    <Avatar
                      src={proof.student?.photo?.url || proof.student?.profilePhotoUrl}
                      name={proof.student?.name}
                      size="md"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          {proof.student?.name || 'Student'}
                        </p>
                        <Badge variant="primary">Class {proof.class}</Badge>
                        <Badge variant={badgeVariant} dot className="capitalize">
                          {proof.status}
                        </Badge>
                      </div>
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        Months: {(proof.months || []).map(formatMonthLabel).join(', ')}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Amount: <span className="font-bold text-slate-800 dark:text-slate-100">₹{proof.amount}</span>
                        {proof.approvedAmount > 0 && proof.approvedAmount !== proof.amount && (
                          <span className="ml-1 text-emerald-600">
                            (Approved ₹{proof.approvedAmount})
                          </span>
                        )}
                        {proof.transactionId && (
                          <span className="ml-2 font-mono">UTR: {proof.transactionId}</span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Submitted {new Date(proof.createdAt).toLocaleString('en-IN')}
                        {proof.receiptNo && ` · Receipt ${proof.receiptNo}`}
                      </p>
                      {proof.note && (
                        <p className="rounded-lg bg-slate-100/80 px-2.5 py-1 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
                          Note: {proof.note}
                        </p>
                      )}
                      {proof.rejectReason && (
                        <p className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                          Rejected: {proof.rejectReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {rawUrl && (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(rawUrl)}
                        className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/80 bg-slate-100 shadow-sm dark:border-white/15"
                        title="View screenshot"
                      >
                        <img
                          src={thumbUrl}
                          alt="Payment proof"
                          loading="lazy"
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                          <Eye className="h-5 w-5 text-white" />
                        </span>
                      </button>
                    )}

                    {proof.status === 'pending' && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="success"
                          icon={CheckCircle2}
                          onClick={() => {
                            setApproveTarget(proof);
                            setApprovedAmount(String(proof.amount || ''));
                            setApproveRemark('');
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          icon={XCircle}
                          onClick={() => {
                            setRejectTarget(proof);
                            setRejectReason('');
                          }}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Zoomable Screenshot Lightbox */}
      <Modal
        isOpen={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl(null)}
        title="Payment Screenshot"
        size="lg"
      >
        {lightboxUrl && (
          <div className="flex flex-col items-center gap-3">
            <img
              src={lightboxUrl}
              alt="Payment proof full view"
              className="max-h-[70vh] w-auto rounded-2xl object-contain"
            />
            <a
              href={lightboxUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Open original in new tab
            </a>
          </div>
        )}
      </Modal>

      {/* Approve Modal */}
      <Modal
        isOpen={Boolean(approveTarget)}
        onClose={() => !approving && setApproveTarget(null)}
        title="Approve Payment Proof"
        subtitle={approveTarget?.student?.name || ''}
        size="sm"
      >
        <form onSubmit={handleApproveSubmit} className="space-y-4">
          <Input
            label="Approved Amount (₹)"
            type="number"
            min="1"
            value={approvedAmount}
            onChange={(e) => setApprovedAmount(e.target.value)}
            helperText={`Expected ₹${approveTarget?.amount || 0}. Enter a lower amount for partial payment.`}
          />
          <Textarea
            label="Remark (optional)"
            rows={2}
            value={approveRemark}
            onChange={(e) => setApproveRemark(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setApproveTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" loading={approving}>
              Confirm Approve
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => !rejecting && setRejectTarget(null)}
        title="Reject Payment Proof"
        subtitle={rejectTarget?.student?.name || ''}
        size="sm"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            label="Rejection Reason"
            required
            rows={3}
            placeholder="e.g., Screenshot is blurry or transaction ID does not match."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={rejecting}>
              Reject &amp; Notify
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
