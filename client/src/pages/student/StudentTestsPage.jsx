import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BookOpenCheck, CheckCircle2, Clock, Flag, XCircle } from 'lucide-react';
import { Badge, Button, EmptyState, GlassCard, Modal, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getAttemptTestId(attempt) {
  if (!attempt?.test) return '';
  return typeof attempt.test === 'object' ? String(attempt.test._id || '') : String(attempt.test);
}

export default function StudentTestsPage() {
  const [tests, setTests] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active test taking state
  const [activeTest, setActiveTest] = useState(null);
  const [answers, setAnswers] = useState({}); // { [questionIndex]: number }
  const [flagged, setFlagged] = useState({}); // { [questionIndex]: boolean }
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Review state
  const [reviewData, setReviewData] = useState(null);

  const fetchTests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.listTests();
      setTests(res.data?.data?.tests || []);
      setAttempts(res.data?.data?.attempts || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load mock tests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const handleSubmitTest = useCallback(async () => {
    if (!activeTest || submitting) return;
    setSubmitting(true);
    try {
      const totalSec = activeTest.durationMinutes * 60;
      const payload = {
        answers: activeTest.questions.map((q) => ({
          questionIndex: q.index,
          selectedOptionIndex: answers[q.index] ?? -1,
          markedForReview: Boolean(flagged[q.index]),
        })),
        timeTakenSeconds: Math.max(0, totalSec - remainingSec),
      };
      const res = await studentApi.submitTest(activeTest._id, payload);
      toast.success('Test submitted and graded!');
      setActiveTest(null);
      setReviewData(res.data?.data || null);
      fetchTests();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not submit test.'));
    } finally {
      setSubmitting(false);
    }
  }, [activeTest, answers, flagged, remainingSec, submitting, fetchTests]);

  // Countdown timer with auto-submit
  useEffect(() => {
    if (!activeTest) return undefined;
    if (remainingSec <= 0) {
      handleSubmitTest();
      return undefined;
    }
    const id = setInterval(() => setRemainingSec((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [activeTest, remainingSec, handleSubmitTest]);

  const attemptByTestId = new Map();
  for (const a of attempts) {
    const testId = getAttemptTestId(a);
    if (testId && !attemptByTestId.has(testId)) {
      attemptByTestId.set(testId, a);
    }
  }

  const startTest = async (testSummary) => {
    if (attemptByTestId.has(String(testSummary._id))) {
      return toast.error('You have already attempted this mock test.');
    }
    try {
      const res = await studentApi.getTestForTaking(testSummary._id);
      const t = res.data?.data?.test;
      if (!t || !t.questions?.length) return toast.error('This test has no questions.');
      setActiveTest(t);
      setAnswers({});
      setFlagged({});
      setCurrentIdx(0);
      setRemainingSec(t.durationMinutes * 60);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not start test.'));
    }
  };

  const openAttemptReview = async (attemptId) => {
    try {
      const res = await studentApi.getAttemptReview(attemptId);
      setReviewData(res.data?.data || null);
    } catch {
      toast.error('Could not load review.');
    }
  };

  // Active Test UI
  if (activeTest) {
    const q = activeTest.questions[currentIdx];
    const selected = answers[q.index];

    return (
      <div className="space-y-5">
        <GlassCard strong padding="p-4 sm:p-5" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-xl font-bold text-slate-800">{activeTest.title}</h1>
            <p className="text-xs text-slate-500">
              {activeTest.subject} &middot; Question {currentIdx + 1} of {activeTest.questions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={remainingSec < 60 ? 'rejected' : 'primary'} icon={Clock}>
              {formatTimer(remainingSec)}
            </Badge>
            <Button variant="success" size="sm" loading={submitting} onClick={handleSubmitTest}>
              Submit Test
            </Button>
          </div>
        </GlassCard>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassCard strong rounded="3xl" padding="p-5 sm:p-7" className="lg:col-span-8 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-bold text-slate-800 sm:text-lg">
                Q{currentIdx + 1}. {q.questionText}
              </p>
              <Badge variant="neutral" className="shrink-0">
                {q.marks}m
              </Badge>
            </div>

            <div className="space-y-2.5">
              {q.options.map((opt, optIdx) => {
                const chosen = selected === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.index]: optIdx }))}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-all ${
                      chosen
                        ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                        : 'border-slate-200/80 bg-white/75 text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold">
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/60">
              <Button
                variant={flagged[q.index] ? 'outline' : 'ghost'}
                size="sm"
                icon={Flag}
                onClick={() => setFlagged((prev) => ({ ...prev, [q.index]: !prev[q.index] }))}
              >
                {flagged[q.index] ? 'Marked for Review' : 'Mark for Review'}
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  disabled={currentIdx >= activeTest.questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(activeTest.questions.length - 1, i + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </GlassCard>

          {/* Question Palette */}
          <GlassCard strong rounded="3xl" padding="p-5" className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-800">Question Palette</h2>
            <div className="grid grid-cols-5 gap-2">
              {activeTest.questions.map((item, idx) => {
                const isAns = answers[item.index] !== undefined;
                const isFlag = Boolean(flagged[item.index]);
                const isCur = idx === currentIdx;
                return (
                  <button
                    key={item.index}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl border text-xs font-bold transition-all ${
                      isCur ? 'ring-2 ring-blue-500' : ''
                    } ${
                      isFlag
                        ? 'bg-amber-500 text-white border-amber-500'
                        : isAns
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : 'bg-white/75 text-slate-600 border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">Mock Tests</h1>
        <p className="mt-1 text-sm text-slate-600">
          Practice timed MCQ tests with instant scoring and detailed answer reviews.
        </p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : tests.length === 0 ? (
        <EmptyState
          icon={BookOpenCheck}
          title="No mock tests available yet"
          description="Published MCQ tests for your class will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tests.map((test) => {
            const existingAttempt = attemptByTestId.get(String(test._id));
            const alreadyAttempted = Boolean(existingAttempt);

            return (
              <GlassCard key={test._id} strong hover className="student-glass-hover flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="sky">{test.subject}</Badge>
                    {alreadyAttempted && <Badge variant="approved">Attempted</Badge>}
                  </div>
                  <h2 className="text-base font-bold text-slate-800 sm:text-lg">{test.title}</h2>
                  {test.description && <p className="text-xs text-slate-600">{test.description}</p>}
                  <p className="text-xs font-medium text-slate-500">
                    {test.questionCount} questions &middot; {test.totalMarks} marks &middot;{' '}
                    {test.durationMinutes} mins
                  </p>
                </div>
                {alreadyAttempted ? (
                  <Button
                    variant="outline"
                    icon={CheckCircle2}
                    onClick={() => openAttemptReview(existingAttempt._id)}
                  >
                    Completed &middot; View Review
                  </Button>
                ) : (
                  <Button icon={BookOpenCheck} onClick={() => startTest(test)}>
                    Start Test
                  </Button>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Attempt History */}
      {attempts.length > 0 && (
        <GlassCard strong rounded="3xl" padding="p-5 sm:p-6" className="space-y-3">
          <h2 className="text-base font-bold text-slate-800 sm:text-lg">Attempt History</h2>
          <div className="space-y-2.5">
            {attempts.map((a) => (
              <div
                key={a._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/70 p-3.5 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-800">{a.test?.title || 'Mock Test'}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(a.submittedAt).toLocaleDateString('en-IN')} &middot; {a.correctCount} correct
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={a.percentage >= 40 ? 'approved' : 'rejected'}>
                    {a.score}/{a.totalMarks} ({a.percentage}%)
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => openAttemptReview(a._id)}>
                    Review
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Answer Review Modal */}
      <Modal
        isOpen={Boolean(reviewData)}
        onClose={() => setReviewData(null)}
        title={`Score: ${reviewData?.attempt?.score ?? 0}/${reviewData?.attempt?.totalMarks ?? 0} (${reviewData?.attempt?.percentage ?? 0}%)`}
        subtitle={reviewData?.testTitle || 'Answer Review'}
        size="lg"
      >
        {reviewData && (
          <div className="space-y-3 max-h-[65vh] overflow-y-auto">
            {(reviewData.review || []).map((item, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-4 text-sm space-y-1.5 ${
                  item.isCorrect
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : 'border-rose-200 bg-rose-50/60'
                }`}
              >
                <div className="flex items-start gap-2 font-bold text-slate-800">
                  {item.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span>
                    Q{idx + 1}. {item.questionText}
                  </span>
                </div>
                <p className="text-xs text-slate-700">
                  <strong>Your answer:</strong>{' '}
                  {item.selectedOptionIndex >= 0
                    ? item.options[item.selectedOptionIndex]
                    : 'Not answered'}
                </p>
                <p className="text-xs text-emerald-800">
                  <strong>Correct answer:</strong> {item.options[item.correctOptionIndex]}
                </p>
                {item.explanation && (
                  <p className="text-xs text-slate-600 italic">{item.explanation}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}