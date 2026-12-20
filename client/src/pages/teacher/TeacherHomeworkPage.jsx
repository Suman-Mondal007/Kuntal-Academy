import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ClipboardList, ExternalLink, Plus, Trash2, Users } from 'lucide-react';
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
} from '../../components/ui';
import ClassFilter from '../../components/common/ClassFilter';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';

const SUBJECTS = ['Mathematics', 'Science', 'English & Literature', 'Social Studies', 'Hindi / Bengali', 'Computer'];

export default function TeacherHomeworkPage() {
  const [classFilter, setClassFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetClass, setTargetClass] = useState('10');
  const [subject, setSubject] = useState('Mathematics');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [maxMarks, setMaxMarks] = useState('10');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [subModal, setSubModal] = useState({ open: false, hw: null, subs: [], loading: false });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHomework = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.listHomework({ class: classFilter });
      setItems(res.data?.data?.homeworks || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load homework.'));
    } finally {
      setLoading(false);
    }
  }, [classFilter]);

  useEffect(() => {
    fetchHomework();
  }, [fetchHomework]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !dueDate) {
      return toast.error('Title, instructions, and due date are required.');
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('class', targetClass);
      fd.append('subject', subject);
      fd.append('description', description.trim());
      fd.append('dueDate', dueDate);
      fd.append('maxMarks', maxMarks);
      if (file) fd.append('file', file);

      await teacherApi.createHomework(fd);
      toast.success('Homework assigned!');
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setDueDate('');
      setFile(null);
      fetchHomework();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to assign homework.'));
    } finally {
      setSaving(false);
    }
  };

  const openSubmissions = async (hw) => {
    setSubModal({ open: true, hw, subs: [], loading: true });
    try {
      const res = await teacherApi.listHomeworkSubmissions(hw._id);
      setSubModal({ open: true, hw, subs: res.data?.data?.submissions || [], loading: false });
    } catch {
      toast.error('Could not load submissions.');
      setSubModal({ open: true, hw, subs: [], loading: false });
    }
  };

  const handleReview = async (sub, marks, remarks) => {
    try {
      await teacherApi.reviewHomeworkSubmission(sub._id, {
        marks: marks === '' ? null : Number(marks),
        remarks,
      });
      toast.success('Submission reviewed.');
      if (subModal.hw) openSubmissions(subModal.hw);
    } catch {
      toast.error('Could not save review.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteHomework(deleteTarget._id);
      toast.success('Homework deleted.');
      setDeleteTarget(null);
      fetchHomework();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Homework Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Assign homework per class and review student submissions.
          </p>
        </div>
        <Button icon={Plus} onClick={() => setCreateOpen(true)}>
          Assign Homework
        </Button>
      </div>

      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <ClassFilter value={classFilter} onChange={setClassFilter} />

        {loading ? (
          <SkeletonCard />
        ) : items.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No homework assigned"
            description="Create a new assignment for students."
            action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>Assign First Homework</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((hw) => (
              <GlassCard key={hw._id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="primary">Class {hw.class}</Badge>
                    <Badge variant="sky">{hw.subject}</Badge>
                    <Badge variant="neutral">Due {new Date(hw.dueDate).toLocaleDateString('en-IN')}</Badge>
                  </div>
                  <h2 className="text-base font-bold text-slate-800">{hw.title}</h2>
                  <p className="text-xs text-slate-600 line-clamp-2">{hw.description}</p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/60 pt-3">
                  <Button size="sm" variant="outline" icon={Users} onClick={() => openSubmissions(hw)}>
                    Submissions ({hw.submissionCount || 0})
                  </Button>
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600" onClick={() => setDeleteTarget(hw)} />
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </GlassCard>

      <Modal isOpen={createOpen} onClose={() => !saving && setCreateOpen(false)} title="Assign Homework" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Class"
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value)}
              options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Class ${i + 1}` }))}
            />
            <Select label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} options={SUBJECTS.map((s) => ({ value: s, label: s }))} />
            <Input label="Due Date" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <Textarea label="Instructions" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Max Marks" type="number" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Attachment (optional)</label>
              <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-xs" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Assign</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={subModal.open}
        onClose={() => setSubModal({ open: false, hw: null, subs: [], loading: false })}
        title={`Submissions: ${subModal.hw?.title || ''}`}
        size="lg"
      >
        {subModal.loading ? (
          <SkeletonCard />
        ) : subModal.subs.length === 0 ? (
          <EmptyState title="No submissions yet" description="Students have not submitted this homework yet." />
        ) : (
          <div className="space-y-3">
            {subModal.subs.map((sub) => (
              <SubmissionRow key={sub._id} sub={sub} maxMarks={subModal.hw?.maxMarks || 10} onReview={handleReview} />
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="danger"
        title="Delete homework?"
        description="This removes the assignment and all its submissions."
        confirmLabel="Delete"
      />
    </div>
  );
}

function SubmissionRow({ sub, maxMarks, onReview }) {
  const [marks, setMarks] = useState(sub.marks ?? '');
  const [remarks, setRemarks] = useState(sub.remarks || '');
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/75 p-4 space-y-2.5 text-sm">
      <div className="flex items-center justify-between">
        <p className="font-bold text-slate-800">{sub.student?.name || 'Student'}</p>
        <Badge variant={sub.status === 'reviewed' ? 'approved' : 'pending'} className="capitalize">
          {sub.status}
        </Badge>
      </div>
      {sub.text && <p className="text-xs text-slate-600 whitespace-pre-line">{sub.text}</p>}
      {sub.files?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sub.files.map((f) => (
            <a
              key={f.url}
              href={resolveAssetUrl(f.url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"
            >
              <ExternalLink className="h-3 w-3" /> {f.name || 'File'}
            </a>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center pt-1">
        <Input
          type="number"
          placeholder={`Marks /${maxMarks}`}
          value={marks}
          onChange={(e) => setMarks(e.target.value)}
          className="sm:w-28"
        />
        <Input
          placeholder="Remarks"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
        <Button size="sm" onClick={() => onReview(sub, marks, remarks)} className="shrink-0">
          Save Review
        </Button>
      </div>
    </div>
  );
}
