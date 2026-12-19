import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, UserCog, X } from 'lucide-react';
import { Badge, Button, EmptyState, GlassCard, Input, SkeletonCard } from '../../components/ui';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';

export default function TeacherRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.listChangeRequests();
      setRequests(res.data?.data?.requests || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load change requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleReview = async (reqItem, action) => {
    setBusyId(reqItem._id);
    try {
      const res = await teacherApi.reviewChangeRequest(reqItem._id, {
        action,
        teacherNote: (notes[reqItem._id] || '').trim(),
      });
      toast.success(res.data?.message || `Request ${action}d.`);
      fetchRequests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not process request.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
          Profile Change Requests
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review student requests to update locked fields (Name, Class, Father&apos;s Name, Email).
        </p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title="No change requests"
          description="Requests submitted by students will appear here for your approval."
        />
      ) : (
        <div className="space-y-3">
          {requests.map((item) => (
            <GlassCard key={item._id} strong className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-800">
                    {item.student?.name || 'Student'}{' '}
                    <span className="text-xs font-medium text-blue-600">
                      (Class {item.student?.class})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Requested field: <strong className="uppercase">{item.field}</strong>
                  </p>
                </div>
                <Badge variant={item.status} dot className="capitalize">
                  {item.status}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm">
                <div className="rounded-xl bg-slate-100/70 p-3">
                  <span className="text-[11px] font-bold uppercase text-slate-400">Current</span>
                  <p className="font-semibold text-slate-700">{item.currentValue}</p>
                </div>
                <div className="rounded-xl bg-blue-50/75 p-3">
                  <span className="text-[11px] font-bold uppercase text-blue-500">Requested</span>
                  <p className="font-bold text-blue-800">{item.requestedValue}</p>
                </div>
              </div>

              {item.reason && <p className="text-xs text-slate-600 italic">Reason: {item.reason}</p>}

              {item.status === 'pending' && (
                <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
                  <Input
                    placeholder="Optional teacher note..."
                    value={notes[item._id] || ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [item._id]: e.target.value }))}
                  />
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="success"
                      icon={Check}
                      loading={busyId === item._id}
                      onClick={() => handleReview(item, 'approve')}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={X}
                      loading={busyId === item._id}
                      onClick={() => handleReview(item, 'reject')}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
