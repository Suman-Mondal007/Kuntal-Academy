import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Trophy } from 'lucide-react';
import { Badge, EmptyState, GlassCard, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';

export default function StudentResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentApi
      .listResults()
      .then((res) => setResults(res.data?.data?.results || []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load results.')))
      .finally(() => setLoading(false));
  }, []);

  const latest = results[0] || null;
  const trendData = [...results]
    .reverse()
    .map((r) => ({ name: r.examName, percentage: r.percentage }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">Results</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your exam marks, subject-wise breakdown, grades, and progress trend.
        </p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No results published yet"
          description="Your teacher will publish your exam report cards here."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {latest && (
              <GlassCard strong rounded="3xl" padding="p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-800 mb-1">
                  Latest Exam: {latest.examName}
                </h2>
                <p className="text-xs text-slate-500 mb-4">Subject-wise marks obtained</p>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={latest.subjects}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      <Bar dataKey="marksObtained" name="Marks" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            )}

            <GlassCard strong rounded="3xl" padding="p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-800 mb-1">Progress Trend</h2>
              <p className="text-xs text-slate-500 mb-4">Overall percentage across exams</p>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      name="%"
                      stroke="#6366F1"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          <GlassCard strong rounded="3xl" padding="p-5 sm:p-6" className="space-y-3">
            <h2 className="text-base font-bold text-slate-800">All Exam Results</h2>
            <div className="space-y-3">
              {results.map((r) => (
                <div
                  key={r._id}
                  className="rounded-2xl border border-white/80 bg-white/70 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-800">{r.examName}</h3>
                      <p className="text-xs text-slate-500">
                        {new Date(r.examDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">
                        {r.totalObtained}/{r.totalMax} ({r.percentage}%)
                      </Badge>
                      <Badge variant={r.percentage >= 40 ? 'approved' : 'rejected'}>
                        {r.grade}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {r.subjects.map((s) => (
                      <span
                        key={s.subject}
                        className="rounded-lg bg-blue-50/80 px-2.5 py-1 text-xs font-semibold text-blue-700"
                      >
                        {s.subject}: {s.marksObtained}/{s.maxMarks}
                      </span>
                    ))}
                  </div>
                  {r.remarks && (
                    <p className="text-xs text-slate-600 italic">Remark: {r.remarks}</p>
                  )}
                </div>
              ))}
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}
