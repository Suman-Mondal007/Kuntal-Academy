import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Link2,
  Plus,
  Trash2,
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
} from '../../components/ui';
import ClassFilter from '../../components/common/ClassFilter';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';

const SUBJECTS = [
  'Mathematics',
  'Science',
  'English & Literature',
  'Social Studies',
  'Hindi / Bengali',
  'Computer',
  'Other',
];

const noteSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(160),
  class: z.coerce.number().int().min(1).max(10),
  subject: z.string().min(2),
  chapter: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  fileType: z.enum(['pdf', 'image', 'link']),
  externalLink: z.string().trim().optional().default(''),
});

export default function TeacherNotesPage() {
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: '',
      class: 10,
      subject: 'Mathematics',
      chapter: '',
      description: '',
      fileType: 'pdf',
      externalLink: '',
    },
  });

  const watchedFileType = form.watch('fileType');

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.listNotes({ class: classFilter });
      const items = res.data?.data?.notes || [];
      setNotes(
        subjectFilter === 'all' ? items : items.filter((n) => n.subject === subjectFilter)
      );
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load notes.'));
    } finally {
      setLoading(false);
    }
  }, [classFilter, subjectFilter]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const openCreate = () => {
    setEditing(null);
    setSelectedFile(null);
    form.reset({
      title: '',
      class: classFilter !== 'all' ? Number(classFilter) : 10,
      subject: subjectFilter !== 'all' ? subjectFilter : 'Mathematics',
      chapter: '',
      description: '',
      fileType: 'pdf',
      externalLink: '',
    });
    setModalOpen(true);
  };

  const openEdit = (note) => {
    setEditing(note);
    setSelectedFile(null);
    form.reset({
      title: note.title,
      class: note.class,
      subject: note.subject,
      chapter: note.chapter || '',
      description: note.description || '',
      fileType: note.fileType,
      externalLink: note.externalLink || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    if (values.fileType === 'link' && !/^https?:\/\//i.test(values.externalLink || '')) {
      toast.error('Please enter a valid http:// or https:// URL.');
      return;
    }
    if (!editing && values.fileType !== 'link' && !selectedFile) {
      toast.error('Please attach a PDF or image file.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => fd.append(k, String(v ?? '')));
      if (selectedFile) fd.append('file', selectedFile);

      if (editing) {
        await teacherApi.updateNote(editing._id, fd);
        toast.success('Note updated.');
      } else {
        await teacherApi.createNote(fd);
        toast.success('Note uploaded!');
      }
      setModalOpen(false);
      await fetchNotes();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save note.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (note) => {
    try {
      const fd = new FormData();
      fd.append('isVisible', String(note.isVisible === false));
      await teacherApi.updateNote(note._id, fd);
      toast.success(note.isVisible === false ? 'Visible to students.' : 'Hidden from students.');
      fetchNotes();
    } catch {
      toast.error('Could not update visibility.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteNote(deleteTarget._id);
      toast.success('Note deleted.');
      setDeleteTarget(null);
      fetchNotes();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete note.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Notes &amp; Study Material
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload chapter-wise PDFs, images, or helpful links for each class.
          </p>
        </div>
        <Button icon={Plus} onClick={openCreate}>
          Add Note
        </Button>
      </div>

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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : notes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No study materials yet"
            description="Upload notes, worksheets, or reference links for students."
            action={<Button icon={Plus} onClick={openCreate}>Add First Note</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {notes.map((note) => {
              const Icon =
                note.fileType === 'link' ? Link2 : note.fileType === 'image' ? ImageIcon : FileText;
              const targetUrl =
                note.fileType === 'link' ? note.externalLink : resolveAssetUrl(note.fileUrl);
              return (
                <GlassCard key={note._id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary">Class {note.class}</Badge>
                        <Badge variant="sky">{note.subject}</Badge>
                        {note.isVisible === false && <Badge variant="neutral">Hidden</Badge>}
                      </div>
                      <Icon className="h-4 w-4 text-blue-500" aria-hidden="true" />
                    </div>
                    <h2 className="text-base font-bold text-slate-800">{note.title}</h2>
                    {note.chapter && (
                      <p className="text-xs font-semibold text-blue-600">Chapter: {note.chapter}</p>
                    )}
                    {note.description && (
                      <p className="text-xs text-slate-600 line-clamp-2">{note.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-3">
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {note.fileType === 'link' ? 'Open Link' : 'View File'}
                    </a>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={note.isVisible === false ? Eye : EyeOff}
                        onClick={() => handleToggleVisible(note)}
                        title="Toggle visibility"
                      >
                        {note.isVisible === false ? 'Show' : 'Hide'}
                      </Button>
                      <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openEdit(note)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2}
                        className="text-rose-600"
                        onClick={() => setDeleteTarget(note)}
                      />
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </GlassCard>

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit Study Material' : 'Add Study Material'}
        size="lg"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Title" required error={form.formState.errors.title?.message} {...form.register('title')} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Class"
              options={Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: `Class ${i + 1}` }))}
              {...form.register('class')}
            />
            <Select
              label="Subject"
              options={SUBJECTS.map((s) => ({ value: s, label: s }))}
              {...form.register('subject')}
            />
            <Select
              label="Type"
              options={[
                { value: 'pdf', label: 'PDF Document' },
                { value: 'image', label: 'Image' },
                { value: 'link', label: 'External Link' },
              ]}
              {...form.register('fileType')}
            />
          </div>
          <Input label="Chapter (optional)" {...form.register('chapter')} />
          <Textarea label="Description (optional)" rows={2} {...form.register('description')} />

          {watchedFileType === 'link' ? (
            <Input
              label="Resource URL"
              placeholder="https://..."
              required
              {...form.register('externalLink')}
            />
          ) : (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Upload File (max 10MB)
              </label>
              <input
                type="file"
                accept={watchedFileType === 'pdf' ? '.pdf' : 'image/jpeg,image/png,image/webp'}
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:min-h-[40px] file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:text-xs file:font-semibold file:text-blue-700"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Upload Note'}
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
        title="Delete this note?"
        description="It will be permanently removed from student study materials."
        confirmLabel="Delete"
      />
    </div>
  );
}
