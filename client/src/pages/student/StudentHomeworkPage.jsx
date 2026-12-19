import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ClipboardList, ExternalLink, Upload } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Modal,
  SkeletonCard,
  Textarea,
} from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';

export default function StudentHomeworkPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [submitTarget, setSubmitTarget] = useState(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchHomework = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.listHomework();
      setItems(res.data?.data?.homeworks || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load homework.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHomework();
  }, [fetchHomework]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!submitTarget) return;
    if (!text.trim() && files.length === 0) {
      return toast.error('Write a response or attach a file.');
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('text', text.trim());
      files.forEach((f) => fd.append('files', f));
      await studentApi.submitHomework(submitTarget._id, fd);
      toast.success('Homework submitted!');
      setSubmitTarget(null);
      setText('');
      setFiles([]);
      fetchHomework();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to submit homework.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">Homework</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track due dates, submit your work, and view teacher remarks.
        </p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No homework assigned yet"
          description="Assignments posted by your teacher will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((hw) => {
            const sub = hw.submission;
            const isOverdue = !sub && new Date(hw.dueDate) < new Date();
            const statusVariant = sub?.status === 'reviewed'
              ? 'approved'
              : sub?.status === 'submitted'
              ? 'sky'
              : isOverdue
              ? 'rejected'
              : 'pending';
            const statusLabel = sub?.status === 'reviewed'
              ? 'Reviewed'
              : sub?.status === 'submitted'
              ? 'Submitted'
              : isOverdue
              ? 'Overdue'
              : 'Pending';

            return (
              <GlassCard key={hw._id} strong className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="primary">{hw.subject}</Badge>
                      <Badge variant={statusVariant} dot>{statusLabel}</Badge>
                      <Badge variant="neutral">
                        Due {new Date(hw.dueDate).toLocaleDateString('en-IN')}
                      </Badge>
                    </div>
                    <h2 className="text-base font-bold text-slate-800">{hw.title}</h2>
                  </div>

                  {!sub && (
                    <Button
                      size="sm"
                      icon={Upload}
                      onClick={() => {
                        setSubmitTarget(hw);
                        setText('');
                        setFiles([]);
                      }}
                    >
                      Submit
                    </Button>
                  )}
                </div>

                <p className="text-sm text-slate-600 whitespace-pre-line">{hw.description}</p>

                {hw.attachmentUrl && (
                  <a
                    href={resolveAssetUrl(hw.attachmentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {hw.attachmentName || 'View teacher attachment'}
                  </a>
                )}

                {sub && (
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5 text-xs space-y-1">
                    <p className="font-bold text-emerald-800">
                      Your Submission ({new Date(sub.submittedAt).toLocaleDateString('en-IN')})
                    </p>
                    {sub.text && <p className="text-slate-700">{sub.text}</p>}
                    {sub.marks !== null && sub.marks !== undefined && (
                      <p className="font-bold text-blue-700">
                        Marks: {sub.marks} / {hw.maxMarks}
                      </p>
                    )}
                    {sub.remarks && <p className="italic text-slate-600">Remark: {sub.remarks}</p>}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(submitTarget)}
        onClose={() => !submitting && setSubmitTarget(null)}
        title={`Submit: ${submitTarget?.title || ''}`}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            label="Your Answer / Notes"
            rows={4}
            placeholder="Write your response or add notes about attached photos..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Attach Files (PDF / Images, max 4)
            </label>
            <input
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 4))}
              className="text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSubmitTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit Homework
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
