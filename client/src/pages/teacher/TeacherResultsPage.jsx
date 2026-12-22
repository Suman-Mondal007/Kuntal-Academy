import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Plus, Trash2, Trophy } from 'lucide-react';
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
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';
import { DEFAULT_SUBJECT } from '../../config/classes';

export default function TeacherResultsPage() {
  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');
  const [subjects, setSubjects] = useState([{ subject: DEFAULT_SUBJECT, marksObtained: '', maxMarks: '100' }]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [resList, stuList] = await Promise.all([
        teacherApi.listResults(),
        teacherApi.listStudents({ status: 'approved', limit: 100 }),
      ]);
      setResults(resList.data?.data?.results || []);
      setStudents(stuList.data?.data?.students || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load results.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSaveResult = async (e) => {
    e.preventDefault();
    if (!studentId || !examName.trim()) return toast.error('Select a student and enter exam name.');
    const cleaned = subjects
      .filter((s) => s.subject.trim() && s.marksObtained !== '')
      .map((s) => ({
        subject: s.subject.trim(),
        marksObtained: Number(s.marksObtained),
        maxMarks: Number(s.maxMarks) || 100,
      }));
    if (cleaned.length === 0) return toast.error('Add at least one subject score.');

    setSaving(true);
    try {
      await teacherApi.createResult({
        studentId,
        examName: examName.trim(),
        examDate,
        subjects: cleaned,
        remarks: remarks.trim(),
      });
      toast.success('Result published!');
      setModalOpen(false);
      setExamName('');
      setRemarks('');
      setSubjects([{ subject: DEFAULT_SUBJECT, marksObtained: '', maxMarks: '100' }]);
      fetchAll();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save result.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteResult(deleteTarget._id);
      toast.success('Result deleted.');
      setDeleteTarget(null);
      fetchAll();
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Student', 'Class', 'Exam', 'Date', 'Total', 'Percentage', 'Grade'];
    const rows = results.map((r) => [
      r.student?.name || '',
      `Class ${r.class}`,
      r.examName,
      new Date(r.examDate).toISOString().slice(0, 10),
      `${r.totalObtained}/${r.totalMax}`,
      `${r.percentage}%`,
      r.grade,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Results_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Results &amp; Marks
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish exam marks with automatic percentage and grade calculation.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" icon={Download} disabled={!results.length} onClick={exportCsv}>
            Export CSV
          </Button>
          <Button icon={Plus} onClick={() => setModalOpen(true)}>
            Add Result
          </Button>
        </div>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No results published yet"
          description="Enter marks for students to publish report cards."
          action={<Button icon={Plus} onClick={() => setModalOpen(true)}>Add First Result</Button>}
        />
      ) : (
        <GlassCard strong padding="p-4 sm:p-5">
          <div className="overflow-x-auto rounded-2xl border border-white/70 bg-white/55">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-blue-50/50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Exam</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-blue-50/30">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800">{r.student?.name || 'Student'}</p>
                      <p className="text-xs text-blue-600">Class {r.class}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{r.examName}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(r.examDate).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">
                      {r.totalObtained}/{r.totalMax} ({r.percentage}%)
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={r.percentage >= 40 ? 'approved' : 'rejected'}>{r.grade}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2}
                        className="text-rose-600"
                        onClick={() => setDeleteTarget(r)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      <Modal isOpen={modalOpen} onClose={() => !saving && setModalOpen(false)} title="Publish Student Result" size="lg">
        <form onSubmit={handleSaveResult} className="space-y-4">
          <Select
            label="Student"
            required
            placeholder="Select approved student"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            options={students.map((s) => ({ value: s._id, label: `${s.name} (Class ${s.class})` }))}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Exam Name" required value={examName} onChange={(e) => setExamName(e.target.value)} placeholder="e.g., Half-Yearly Exam" />
            <Input label="Exam Date" type="date" required value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700">Subjects &amp; Marks</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={Plus}
                onClick={() => setSubjects((prev) => [...prev, { subject: '', marksObtained: '', maxMarks: '100' }])}
              >
                Add Subject
              </Button>
            </div>
            {subjects.map((sub, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  <Input
                    placeholder="Subject"
                    value={sub.subject}
                    onChange={(e) =>
                      setSubjects((p) => p.map((item, i) => (i === idx ? { ...item, subject: e.target.value } : item)))
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    placeholder="Obtained"
                    value={sub.marksObtained}
                    onChange={(e) =>
                      setSubjects((p) =>
                        p.map((item, i) => (i === idx ? { ...item, marksObtained: e.target.value } : item))
                      )
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    placeholder="Max"
                    value={sub.maxMarks}
                    onChange={(e) =>
                      setSubjects((p) => p.map((item, i) => (i === idx ? { ...item, maxMarks: e.target.value } : item)))
                    }
                  />
                </div>
                <div className="col-span-1 text-right">
                  {subjects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSubjects((p) => p.filter((_, i) => i !== idx))}
                      className="text-rose-600 text-xs font-bold"
                    >
                      X
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Textarea label="Teacher Remarks (optional)" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Publish Result
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="danger"
        title="Delete result?"
        description="This permanently removes this exam result."
        confirmLabel="Delete"
      />
    </div>
  );
}
