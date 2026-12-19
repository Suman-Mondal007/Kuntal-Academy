import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BookOpenCheck, Plus, Trash2, Users } from 'lucide-react';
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

const SUBJECTS = ['Mathematics', 'Science', 'English & Literature', 'Social Studies', 'Hindi / Bengali', 'Computer'];

const emptyQuestion = () => ({
  questionText: '',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  marks: 1,
  explanation: '',
});

export default function TeacherExamsPage() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetClass, setTargetClass] = useState('10');
  const [subject, setSubject] = useState('Mathematics');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [saving, setSaving] = useState(false);

  const [attemptsModal, setAttemptsModal] = useState({ open: false, test: null, attempts: [], loading: false });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teacherApi.listTests();
      setTests(res.data?.data?.tests || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load exams.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const updateQuestion = (idx, field, val) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, [field]: val } : q)));
  };

  const updateOption = (qIdx, optIdx, val) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, options: q.options.map((o, j) => (j === optIdx ? val : o)) } : q
      )
    );
  };

  const handleCreateTest = async (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error('Test title is required.');
    const validQuestions = questions.map((q) => ({
      questionText: q.questionText.trim(),
      options: q.options.map((o) => o.trim()).filter(Boolean),
      correctOptionIndex: Number(q.correctOptionIndex),
      marks: Number(q.marks) || 1,
      explanation: q.explanation.trim(),
    }));
    if (validQuestions.some((q) => q.questionText.length < 3 || q.options.length < 2)) {
      return toast.error('Each question needs text and at least 2 options.');
    }

    setSaving(true);
    try {
      await teacherApi.createTest({
        title: title.trim(),
        class: Number(targetClass),
        subject,
        description: description.trim(),
        durationMinutes: Number(durationMinutes) || 20,
        isPublished: true,
        questions: validQuestions,
      });
      toast.success('Mock test created and published!');
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setQuestions([emptyQuestion()]);
      fetchTests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create test.'));
    } finally {
      setSaving(false);
    }
  };

  const viewAttempts = async (test) => {
    setAttemptsModal({ open: true, test, attempts: [], loading: true });
    try {
      const res = await teacherApi.listTestAttempts(test._id);
      setAttemptsModal({ open: true, test, attempts: res.data?.data?.attempts || [], loading: false });
    } catch {
      toast.error('Could not load attempts.');
      setAttemptsModal({ open: true, test, attempts: [], loading: false });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teacherApi.deleteTest(deleteTarget._id);
      toast.success('Mock test deleted.');
      setDeleteTarget(null);
      fetchTests();
    } catch {
      toast.error('Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Exams &amp; Mock Tests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create MCQ mock tests by class and track student attempts and averages.
          </p>
        </div>
        <Button icon={Plus} onClick={() => setCreateOpen(true)}>
          Create Mock Test
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : tests.length === 0 ? (
        <EmptyState
          icon={BookOpenCheck}
          title="No mock tests yet"
          description="Build your first MCQ test for students to practice online."
          action={<Button icon={Plus} onClick={() => setCreateOpen(true)}>Create First Test</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tests.map((test) => (
            <GlassCard key={test._id} strong className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="primary">Class {test.class}</Badge>
                  <Badge variant="sky">{test.subject}</Badge>
                  <Badge variant={test.isPublished ? 'approved' : 'neutral'}>
                    {test.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                <h2 className="text-base font-bold text-slate-800 sm:text-lg">{test.title}</h2>
                <p className="text-xs text-slate-500">
                  {test.questions?.length || 0} Qs &middot; {test.totalMarks} marks &middot;{' '}
                  {test.durationMinutes} mins
                </p>
                <p className="text-xs font-semibold text-blue-600">
                  {test.attemptCount || 0} attempt(s) &middot; Avg: {test.avgPercentage || 0}%
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-200/60 pt-3">
                <Button size="sm" variant="outline" icon={Users} onClick={() => viewAttempts(test)}>
                  Attempts ({test.attemptCount || 0})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  className="text-rose-600"
                  onClick={() => setDeleteTarget(test)}
                />
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Create MCQ Test Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        title="Create MCQ Mock Test"
        size="xl"
      >
        <form onSubmit={handleCreateTest} className="space-y-4">
          <Input label="Test Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Quadratic Equations Quiz" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Class"
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value)}
              options={Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `Class ${i + 1}` }))}
            />
            <Select
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              options={SUBJECTS.map((s) => ({ value: s, label: s }))}
            />
            <Input
              label="Duration (mins)"
              type="number"
              min="5"
              max="180"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
          </div>
          <Textarea label="Description (optional)" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />

          <div className="space-y-4 border-t border-slate-200/70 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Questions ({questions.length})</h3>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={Plus}
                onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
              >
                Add Question
              </Button>
            </div>

            {questions.map((q, qIdx) => (
              <div key={qIdx} className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-blue-700">Question {qIdx + 1}</span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <Input
                  placeholder="Write question text..."
                  value={q.questionText}
                  onChange={(e) => updateQuestion(qIdx, 'questionText', e.target.value)}
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => (
                    <Input
                      key={optIdx}
                      placeholder={`Option ${optIdx + 1}`}
                      value={opt}
                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Correct Option"
                    value={String(q.correctOptionIndex)}
                    onChange={(e) => updateQuestion(qIdx, 'correctOptionIndex', Number(e.target.value))}
                    options={[0, 1, 2, 3].map((idx) => ({ value: String(idx), label: `Option ${idx + 1}` }))}
                  />
                  <Input
                    label="Marks"
                    type="number"
                    min="1"
                    max="20"
                    value={q.marks}
                    onChange={(e) => updateQuestion(qIdx, 'marks', Number(e.target.value))}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Publish Test
            </Button>
          </div>
        </form>
      </Modal>

      {/* Attempts Modal */}
      <Modal
        isOpen={attemptsModal.open}
        onClose={() => setAttemptsModal({ open: false, test: null, attempts: [], loading: false })}
        title={`Attempts: ${attemptsModal.test?.title || ''}`}
        size="lg"
      >
        {attemptsModal.loading ? (
          <SkeletonCard />
        ) : attemptsModal.attempts.length === 0 ? (
          <EmptyState title="No attempts yet" description="Students have not attempted this test yet." />
        ) : (
          <div className="space-y-2.5">
            {attemptsModal.attempts.map((a) => (
              <div
                key={a._id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white/75 p-3.5 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-800">{a.student?.name || 'Student'}</p>
                  <p className="text-xs text-slate-500">
                    Class {a.student?.class} &middot; {a.correctCount} correct, {a.wrongCount} wrong
                  </p>
                </div>
                <Badge variant={a.percentage >= 40 ? 'approved' : 'rejected'}>
                  {a.score}/{a.totalMarks} ({a.percentage}%)
                </Badge>
              </div>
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
        title="Delete mock test?"
        description="This permanently removes the test and all student attempts."
        confirmLabel="Delete"
      />
    </div>
  );
}
