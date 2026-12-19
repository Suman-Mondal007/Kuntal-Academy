import { useCallback, useEffect, useState } from 'react';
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
  CheckCircle2,
  Eye,
  EyeOff,
  MessageSquareHeart,
  Search,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  Select,
  SkeletonCard,
  StatCard,
  Textarea,
} from '../../components/ui';
import ClassFilter from '../../components/common/ClassFilter';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';

const CATEGORIES = [
  'Teaching',
  'Study material',
  'Doubts',
  'App experience',
  'Suggestion',
  'Other',
];

const STATUS_BADGE = {
  new: { variant: 'pending', label: 'New' },
  read: { variant: 'primary', label: 'Read' },
  resolved: { variant: 'approved', label: 'Resolved' },
};

export default function TeacherFeedbackPage() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, unreadCount: 0, averageRating: 0, distribution: [] });
  const [loading, setLoading] = useState(true);

  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [detailItem, setDetailItem] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        teacherApi.listFeedback({
          class: classFilter,
          status: statusFilter,
          rating: ratingFilter,
          category: categoryFilter,
          search: search.trim(),
        }),
        teacherApi.getFeedbackStats(),
      ]);
      setItems(listRes.data?.data?.feedback || []);
      setStats(
        statsRes.data?.data || { total: 0, unreadCount: 0, averageRating: 0, distribution: [] }
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load feedback inbox.'));
    } finally {
      setLoading(false);
    }
  }, [classFilter, statusFilter, ratingFilter, categoryFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTogglePublic = async (item) => {
    try {
      const res = await teacherApi.updateFeedback(item._id, {
        hiddenFromPublic: !item.hiddenFromPublic,
      });
      const updated = res.data?.data?.feedback;
      toast.success(
        updated?.hiddenFromPublic ? 'Hidden from website.' : 'Visible on website (if eligible).'
      );
      if (detailItem?._id === item._id && updated) setDetailItem(updated);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update visibility.'));
    }
  };

  const handleMarkStatus = async (item, status) => {
    try {
      const res = await teacherApi.updateFeedback(item._id, { status });
      const updated = res.data?.data?.feedback;
      toast.success(`Marked as ${status}.`);
      if (detailItem?._id === item._id && updated) setDetailItem(updated);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update status.'));
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!detailItem) return;
    if (replyText.trim().length < 2) {
      toast.error('Please enter a reply.');
      return;
    }
    setReplying(true);
    try {
      const res = await teacherApi.replyFeedback(detailItem._id, { reply: replyText.trim() });
      setDetailItem(res.data?.data?.feedback || null);
      setReplyText('');
      toast.success('Reply sent to student!');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send reply.'));
    } finally {
      setReplying(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteFeedback(deleteTarget._id);
      toast.success('Feedback deleted.');
      if (detailItem?._id === deleteTarget._id) setDetailItem(null);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete feedback.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 dark:text-slate-100 sm:text-3xl">
          Student Feedback
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review student ratings, reply directly, and choose which reviews appear on the landing page.
        </p>
      </div>

      {/* Summary & Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 lg:col-span-5 lg:grid-cols-1">
          <StatCard
            label="Average Rating"
            value={stats.averageRating ? `${stats.averageRating} / 5` : '—'}
            icon={Star}
            tone="amber"
          />
          <StatCard
            label="Unread Feedback"
            value={stats.unreadCount}
            subtitle={`Total received: ${stats.total}`}
            icon={MessageSquareHeart}
            tone="blue"
          />
        </div>
        <GlassCard strong rounded="3xl" padding="p-5" className="lg:col-span-7">
          <h2 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            Rating Distribution
          </h2>
          <div className="h-[170px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="rating" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="count" name="Reviews" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Filters */}
      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <ClassFilter value={classFilter} onChange={setClassFilter} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            icon={Search}
            placeholder="Search name or message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            placeholder=""
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'new', label: 'New' },
              { value: 'read', label: 'Read' },
              { value: 'resolved', label: 'Resolved' },
            ]}
          />
          <Select
            placeholder=""
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Ratings' },
              { value: '5', label: '5 Stars' },
              { value: '4', label: '4 Stars' },
              { value: '3', label: '3 Stars' },
              { value: '2', label: '2 Stars' },
              { value: '1', label: '1 Star' },
            ]}
          />
          <Select
            placeholder=""
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              ...CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>
      </GlassCard>

      {/* Inbox */}
      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          title="No feedback found"
          description="Student reviews matching your filters will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const badge = STATUS_BADGE[item.status] || STATUS_BADGE.new;
            const eligiblePublic = item.allowPublic && !item.hiddenFromPublic && item.rating >= 4;
            return (
              <GlassCard
                key={item._id}
                strong
                padding="p-4 sm:p-5"
                className="cursor-pointer transition hover:-translate-y-0.5"
                onClick={() => {
                  setDetailItem(item);
                  setReplyText(item.teacherReply || '');
                  if (item.status === 'new') {
                    handleMarkStatus(item, 'read');
                  }
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Avatar
                      src={item.student?.photo?.url || item.student?.profilePhotoUrl}
                      name={item.studentName}
                      size="md"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          {item.studentName}
                        </p>
                        <Badge variant="primary">Class {item.class}</Badge>
                        <Badge variant={badge.variant} dot>{badge.label}</Badge>
                        {eligiblePublic && <Badge variant="approved">On Website</Badge>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3.5 w-3.5 ${
                                s <= item.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="text-xs font-medium text-slate-500">{item.category}</span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-2">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(item.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {item.allowPublic && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={item.hiddenFromPublic ? Eye : EyeOff}
                        onClick={() => handleTogglePublic(item)}
                      >
                        {item.hiddenFromPublic ? 'Show' : 'Hide'}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      className="text-rose-600"
                      onClick={() => setDeleteTarget(item)}
                    />
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Detail & Reply Modal */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title="Feedback Details"
        subtitle={detailItem ? `${detailItem.studentName} · Class ${detailItem.class}` : ''}
        size="md"
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-5 w-5 ${
                      s <= detailItem.rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {detailItem.status !== 'resolved' && (
                  <Button
                    size="sm"
                    variant="success"
                    icon={CheckCircle2}
                    onClick={() => handleMarkStatus(detailItem, 'resolved')}
                  >
                    Mark Resolved
                  </Button>
                )}
                {detailItem.allowPublic && (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={detailItem.hiddenFromPublic ? Eye : EyeOff}
                    onClick={() => handleTogglePublic(detailItem)}
                  >
                    {detailItem.hiddenFromPublic ? 'Show on Website' : 'Hide from Website'}
                  </Button>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50/90 p-4 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-200 whitespace-pre-wrap">
              {detailItem.message}
            </div>

            <form onSubmit={handleReply} className="space-y-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
              <Textarea
                label="Reply to Student"
                rows={3}
                placeholder="Write a warm, helpful reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setDetailItem(null)}>
                  Close
                </Button>
                <Button type="submit" icon={Send} loading={replying}>
                  Send Reply
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="danger"
        title="Delete feedback?"
        description="This permanently removes this feedback from the inbox and website."
        confirmLabel="Delete"
      />
    </div>
  );
}
