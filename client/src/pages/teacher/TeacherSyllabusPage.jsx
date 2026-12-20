import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { BookMarked, Edit3, Plus, Trash2 } from 'lucide-react';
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
import { getErrorMessage } from '../../services/api';

const SUBJECTS = [
  'Mathematics',
  'Science',
  'English & Literature',
  'Social Studies',
  'Hindi / Bengali',
  'Computer',
];

const STATUS_META = {
  not_started: { label: 'Not Started', variant: 'neutral' },
  in_progress: { label: 'In Progress', variant: 'pending' },
  completed: { label: 'Completed', variant: 'approved' },
};

const syllabusSchema = z.object({
  class: z.coerce.number().int().min(1).max(10),
  subject: z.string().min(2),
  chapterName: z.string().trim().min(2, 'Chapter name is required.').max(160),
  topics: z.string().trim().max(1500).optional().default(''),
  plannedDate: z.string().optional().default(''),
  status: z.enum(['not_started', 'in_progress', 'completed']),
});

export default function TeacherSyllabusPage() {
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [chapters, setChapters] = useState([]);
  const [summary, setSummary] = useState({ total: 0, completed: 0, inProgress: 0, overallPct: 0 });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(syllabusSchema),
    defaultValues: {
      class: 10,
      subject: 'Mathematics',
      chapterName: '',
      topics: '',
      plannedDate: '',
      status: 'not_started',
    },
  });

  const fetchSyllabus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.listSyllabus({ class: classFilter, subject: subjectFilter });
      setChapters(res.data?.data?.chapters || []);
      setSummary(res.data?.data?.summary || { total: 0, completed: 0, inProgress: 0, overallPct: 0 });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load syllabus.'));
    } finally {
      setLoading(false);
    }
  }, [classFilter, subjectFilter]);

  useEffect(() => {
    fetchSyllabus();
  }, [fetchSyllabus]);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      class: classFilter !== 'all' ? Number(classFilter) : 10,
      subject: subjectFilter !== 'all' ? subjectFilter : 'Mathematics',
      chapterName: '',
      topics: '',
      plannedDate: '',
      status: 'not_started',
    });
    setModalOpen(true);
  };

  const openEdit = (ch) => {
    setEditing(ch);
    form.reset({
      class: ch.class,
      subject: ch.subject,
      chapterName: ch.chapterName,
      topics: ch.topics || '',
      plannedDate: ch.plannedDate ? new Date(ch.plannedDate).toISOString().slice(0, 10) : '',
      status: ch.status,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await teacherApi.updateSyllabus(editing._id, values);
        toast.success('Chapter updated.');
      } else {
        await teacherApi.createSyllabus(values);
        toast.success('Chapter added to syllabus.');
      }
      setModalOpen(false);
      fetchSyllabus();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save chapter.'));
    }
  };

  const handleStatusChange = async (ch, status) => {
    try {
      await teacherApi.updateSyllabus(ch._id, { status });
      toast.success('Progress updated.');
      fetchSyllabus();
    } catch {
      toast.error('Could not update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteSyllabus(deleteTarget._id);
      toast.success('Chapter deleted.');
      setDeleteTarget(null);
      fetchSyllabus();
    } catch {
      toast.error('Could not delete chapter.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Syllabus Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track chapter-wise completion across Class 1 to 12.
          </p>
        </div>
        <Button icon={Plus} onClick={openCreate}>
          Add Chapter
        </Button>
      </div>

      {/* Progress Banner */}
      <GlassCard strong padding="p-5" className="space-y-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold text-slate-800">Overall Completion</span>
          <span className="font-extrabold text-blue-600">
            {summary.overallPct}% ({summary.completed}/{summary.total} chapters)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-blue-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${summary.overallPct}%` }}
          />
        </div>
      </GlassCard>

      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <ClassFilter value={classFilter} onChange={setClassFilter} />
          <div className="w-full sm:w-48">
            <Select
              placeholder=""
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Subjects' },
                ...SUBJECTS.map((s) => ({ value: s, label: s })),
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : chapters.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No syllabus chapters added"
            description="Add chapters and topics so students can track their learning progress."
            action={<Button icon={Plus} onClick={openCreate}>Add First Chapter</Button>}
          />
        ) : (
          <div className="space-y-3">
            {chapters.map((ch) => {
              const meta = STATUS_META[ch.status] || STATUS_META.not_started;
              return (
                <div
                  key={ch._id}
                  className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="primary">Class {ch.class}</Badge>
                      <Badge variant="sky">{ch.subject}</Badge>
                      <Badge variant={meta.variant} dot>{meta.label}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-slate-800">{ch.chapterName}</h3>
                    {ch.topics && <p className="text-xs text-slate-600">{ch.topics}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${ch.chapterName}`}
                      value={ch.status}
                      onChange={(e) => handleStatusChange(ch, e.target.value)}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                    <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openEdit(ch)} />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      className="text-rose-600"
                      onClick={() => setDeleteTarget(ch)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Chapter' : 'Add Syllabus Chapter'}
        size="md"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Class"
              options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `Class ${i + 1}` }))}
              {...form.register('class')}
            />
            <Select
              label="Subject"
              options={SUBJECTS.map((s) => ({ value: s, label: s }))}
              {...form.register('subject')}
            />
          </div>
          <Input label="Chapter Name" required error={form.formState.errors.chapterName?.message} {...form.register('chapterName')} />
          <Textarea label="Topics covered" rows={2} {...form.register('topics')} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Planned Date" type="date" {...form.register('plannedDate')} />
            <Select
              label="Status"
              options={[
                { value: 'not_started', label: 'Not Started' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'completed', label: 'Completed' },
              ]}
              {...form.register('status')}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Save Chapter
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
        title="Delete chapter?"
        description="This removes the chapter from the syllabus tracker."
        confirmLabel="Delete"
      />
    </div>
  );
}
