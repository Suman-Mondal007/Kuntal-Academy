import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BookMarked } from 'lucide-react';
import { Badge, EmptyState, GlassCard, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';

const STATUS_META = {
  not_started: { label: 'Not Started', variant: 'neutral' },
  in_progress: { label: 'In Progress', variant: 'pending' },
  completed: { label: 'Completed', variant: 'approved' },
};

export default function StudentSyllabusPage() {
  const [chapters, setChapters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState('all');
  const [summary, setSummary] = useState({ total: 0, completed: 0, overallPct: 0 });
  const [loading, setLoading] = useState(true);

  const fetchSyllabus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.listSyllabus({ subject });
      const data = res.data?.data;
      setChapters(data?.chapters || []);
      setSubjects(data?.subjects || []);
      setSummary(data?.summary || { total: 0, completed: 0, overallPct: 0 });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load syllabus.'));
    } finally {
      setLoading(false);
    }
  }, [subject]);

  useEffect(() => {
    fetchSyllabus();
  }, [fetchSyllabus]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">Syllabus</h1>
        <p className="mt-1 text-sm text-slate-600">
          Read-only view of your class syllabus and completion progress.
        </p>
      </div>

      <GlassCard strong padding="p-5" className="space-y-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold text-slate-800">Class Completion</span>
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

      {subjects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {['all', ...subjects].map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubject(sub)}
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-all ${
                subject === sub
                  ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                  : 'border-white/75 bg-white/70 text-slate-600 hover:bg-blue-50'
              }`}
            >
              {sub === 'all' ? 'All Subjects' : sub}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : chapters.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No syllabus chapters yet"
          description="Your teacher will publish the chapter-wise syllabus soon."
        />
      ) : (
        <div className="space-y-3">
          {chapters.map((ch) => {
            const meta = STATUS_META[ch.status] || STATUS_META.not_started;
            return (
              <GlassCard key={ch._id} strong className="student-tile-hover space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="sky">{ch.subject}</Badge>
                    <Badge variant={meta.variant} dot>{meta.label}</Badge>
                  </div>
                  {ch.plannedDate && (
                    <span className="text-xs text-slate-500">
                      Target: {new Date(ch.plannedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-bold text-slate-800">{ch.chapterName}</h2>
                {ch.topics && <p className="text-xs text-slate-600">{ch.topics}</p>}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
