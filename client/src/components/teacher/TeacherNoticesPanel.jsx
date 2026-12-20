import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Bell,
  Edit3,
  ExternalLink,
  Paperclip,
  Pin,
  Plus,
  Trash2,
  X,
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
  Textarea,
} from '../ui';
import { api, getErrorMessage, resolveAssetUrl } from '../../services/api';

const CATEGORIES = ['General', 'Exam', 'Holiday', 'Fees', 'Event'];
const CLASS_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);

const noticeSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(160),
  content: z.string().trim().min(5, 'Notice body must be at least 5 characters.').max(4000),
  category: z.enum(['General', 'Exam', 'Holiday', 'Fees', 'Event']),
});

const CATEGORY_VARIANTS = {
  General: 'neutral',
  Exam: 'indigo',
  Holiday: 'approved',
  Fees: 'pending',
  Event: 'sky',
};

function formatDate(val) {
  if (!val) return '';
  return new Date(val).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function TeacherNoticesPanel() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [isImportant, setIsImportant] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [allClasses, setAllClasses] = useState(true);
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(noticeSchema),
    defaultValues: { title: '', content: '', category: 'General' },
  });

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/teacher/notices');
      setNotices(res.data?.data?.notices || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load notices.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const openCreateModal = () => {
    setEditingNotice(null);
    form.reset({ title: '', content: '', category: 'General' });
    setIsImportant(false);
    setSendEmail(false);
    setAllClasses(true);
    setSelectedClasses([]);
    setAttachmentFile(null);
    setRemoveExistingAttachment(false);
    setModalOpen(true);
  };

  const openEditModal = (notice) => {
    setEditingNotice(notice);
    form.reset({
      title: notice.title,
      content: notice.content,
      category: notice.category || 'General',
    });
    setIsImportant(Boolean(notice.isImportant));
    setSendEmail(false);
    const hasTargets = Array.isArray(notice.targetClasses) && notice.targetClasses.length > 0;
    setAllClasses(!hasTargets);
    setSelectedClasses(hasTargets ? notice.targetClasses : []);
    setAttachmentFile(null);
    setRemoveExistingAttachment(false);
    setModalOpen(true);
  };

  const toggleClass = (cls) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls].sort((a, b) => a - b)
    );
  };

  const onSubmit = async (values) => {
    if (!allClasses && selectedClasses.length === 0) {
      toast.error('Select at least one class, or choose "All Classes".');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', values.title);
      fd.append('content', values.content);
      fd.append('category', values.category);
      fd.append('isImportant', String(isImportant));
      fd.append('sendEmail', String(sendEmail));
      fd.append('targetClasses', JSON.stringify(allClasses ? [] : selectedClasses));
      if (attachmentFile) fd.append('file', attachmentFile);
      if (removeExistingAttachment) fd.append('removeAttachment', 'true');

      if (editingNotice) {
        const res = await api.patch(`/teacher/notices/${editingNotice._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(res.data?.message || 'Notice updated.');
      } else {
        const res = await api.post('/teacher/notices', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(res.data?.message || 'Notice posted!');
      }

      setModalOpen(false);
      await fetchNotices();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save notice.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/teacher/notices/${deleteTarget._id}`);
      toast.success('Notice deleted.');
      setDeleteTarget(null);
      await fetchNotices();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete notice.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Notice Board Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Post, pin, edit, or remove announcements for all classes or selected classes.
          </p>
        </div>
        <Button icon={Plus} onClick={openCreateModal}>
          Post Notice
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : notices.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notices posted yet"
          description="Keep students and parents informed with exam schedules, holidays, and important updates."
          action={
            <Button icon={Plus} onClick={openCreateModal}>
              Post First Notice
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notices.map((notice) => (
            <GlassCard key={notice._id} strong className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {notice.isImportant && (
                      <Badge variant="rejected" icon={Pin}>
                        Pinned
                      </Badge>
                    )}
                    <Badge variant={CATEGORY_VARIANTS[notice.category] || 'neutral'}>
                      {notice.category}
                    </Badge>
                    <Badge variant="primary">
                      {notice.targetClasses?.length > 0
                        ? `Class ${notice.targetClasses.join(', ')}`
                        : 'All Classes'}
                    </Badge>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {formatDate(notice.createdAt)}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-800 sm:text-lg">{notice.title}</h2>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600 line-clamp-4">
                    {notice.content}
                  </p>
                </div>

                {notice.attachmentUrl && (
                  <a
                    href={resolveAssetUrl(notice.attachmentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="truncate max-w-[200px]">
                      {notice.attachmentName || 'View attachment'}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
                <span className="text-xs text-slate-500">
                  Read by {notice.readBy?.length || 0} student
                  {(notice.readBy?.length || 0) === 1 ? '' : 's'}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Edit3}
                    onClick={() => openEditModal(notice)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={() => setDeleteTarget(notice)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingNotice ? 'Edit Notice' : 'Post New Notice'}
        subtitle="Students receive an in-app notification immediately when posted."
        size="lg"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Notice Title"
            required
            placeholder="e.g., Unit Test Schedule for December"
            error={form.formState.errors.title?.message}
            {...form.register('title')}
          />

          <Select
            label="Category"
            required
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            error={form.formState.errors.category?.message}
            {...form.register('category')}
          />

          <Textarea
            label="Notice Body"
            required
            rows={4}
            placeholder="Write the full announcement details..."
            error={form.formState.errors.content?.message}
            {...form.register('content')}
          />

          {/* Target Classes */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Target Audience</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAllClasses(true)}
                className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  allClasses
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white/75 text-slate-700 hover:bg-blue-50'
                }`}
              >
                All Classes (1–12)
              </button>
              <button
                type="button"
                onClick={() => setAllClasses(false)}
                className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  !allClasses
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white/75 text-slate-700 hover:bg-blue-50'
                }`}
              >
                Specific Classes
              </button>
            </div>

            {!allClasses && (
              <div className="grid grid-cols-5 gap-2 pt-1 sm:grid-cols-10">
                {CLASS_NUMBERS.map((cls) => {
                  const selected = selectedClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${
                        selected
                          ? 'border-blue-500 bg-blue-100 text-blue-700'
                          : 'border-slate-200 bg-white/70 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Attachment */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Attachment <span className="text-xs font-normal text-slate-400">(optional PDF/Image)</span>
            </label>
            <input
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setAttachmentFile(e.target.files?.[0] || null);
                setRemoveExistingAttachment(false);
              }}
              className="block w-full text-xs text-slate-600 file:mr-3 file:min-h-[40px] file:cursor-pointer file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            {editingNotice?.attachmentUrl && !removeExistingAttachment && !attachmentFile && (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                <span className="truncate text-slate-700">
                  Current: {editingNotice.attachmentName || 'Attachment'}
                </span>
                <button
                  type="button"
                  onClick={() => setRemoveExistingAttachment(true)}
                  className="ml-2 inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-6 pt-1">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isImportant}
                onChange={(e) => setIsImportant(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              Pin as Important
            </label>
            {!editingNotice && (
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Also send email alerts
              </label>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingNotice ? 'Save Changes' : 'Publish Notice'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        variant="danger"
        title="Delete this notice?"
        description="It will be permanently removed from the Student Notice Board."
        confirmLabel="Delete Notice"
      />
    </div>
  );
}
