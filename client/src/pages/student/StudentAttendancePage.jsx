import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import { Badge, Button, GlassCard, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_STYLE = {
  present: 'bg-emerald-500 text-white border-emerald-500',
  absent: 'bg-rose-500 text-white border-rose-500',
  leave: 'bg-amber-500 text-white border-amber-500',
};

function addMonths(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export default function StudentAttendancePage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [records, setRecords] = useState([]);
  const [monthly, setMonthly] = useState({ present: 0, absent: 0, leave: 0, total: 0, percentage: 0 });
  const [overall, setOverall] = useState({ present: 0, absent: 0, leave: 0, total: 0, percentage: 0 });
  const [loading, setLoading] = useState(true);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.getAttendance({ month });
      const data = res.data?.data;
      setRecords(data?.records || []);
      setMonthly(data?.monthlySummary || { present: 0, absent: 0, leave: 0, total: 0, percentage: 0 });
      setOverall(data?.overallSummary || { present: 0, absent: 0, leave: 0, total: 0, percentage: 0 });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load attendance.'));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const recordMap = useMemo(() => {
    const map = new Map();
    records.forEach((r) => map.set(r.dateKey, r));
    return map;
  }, [records]);

  const calendarCells = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells = Array.from({ length: firstDay }, () => null);
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${month}-${String(day).padStart(2, '0')}`;
      cells.push({ day, dateKey, record: recordMap.get(dateKey) || null });
    }
    return cells;
  }, [month, recordMap]);

  // SVG progress ring values
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (overall.percentage / 100) * circumference;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">Attendance</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track your monthly class presence and overall attendance percentage.
        </p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Overall Ring Summary */}
          <GlassCard strong rounded="3xl" padding="p-6" className="lg:col-span-4 flex flex-col items-center justify-center text-center gap-4">
            <div className="relative h-28 w-28">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r={radius} strokeWidth="9" className="fill-none stroke-blue-100" />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="fill-none stroke-blue-600 transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-slate-800">{overall.percentage}%</span>
                <span className="text-[10px] font-semibold text-slate-500">Overall</span>
              </div>
            </div>

            <div className="grid w-full grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50 p-2.5">
                <p className="font-extrabold text-emerald-700 text-base">{monthly.present}</p>
                <p className="text-emerald-700/80 font-semibold">Present</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-2.5">
                <p className="font-extrabold text-rose-700 text-base">{monthly.absent}</p>
                <p className="text-rose-700/80 font-semibold">Absent</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-2.5">
                <p className="font-extrabold text-amber-700 text-base">{monthly.leave}</p>
                <p className="text-amber-700/80 font-semibold">Leave</p>
              </div>
            </div>

            <Badge variant={overall.percentage < 75 && overall.total > 0 ? 'rejected' : 'approved'} icon={GraduationCap}>
              {overall.total === 0
                ? 'No classes marked yet'
                : `${overall.present}/${overall.total} total days present`}
            </Badge>
          </GlassCard>

          {/* Monthly Calendar */}
          <GlassCard strong rounded="3xl" padding="p-5 sm:p-6" className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Button variant="secondary" size="sm" icon={ChevronLeft} onClick={() => setMonth((m) => addMonths(m, -1))} />
              <h2 className="text-base font-bold text-slate-800 sm:text-lg">{formatMonthLabel(month)}</h2>
              <Button variant="secondary" size="sm" icon={ChevronRight} onClick={() => setMonth((m) => addMonths(m, 1))} />
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-slate-400">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const status = cell.record?.status;
                return (
                  <div
                    key={cell.dateKey}
                    title={status ? `${cell.dateKey}: ${status}` : cell.dateKey}
                    className={`flex aspect-square flex-col items-center justify-center rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                      status
                        ? STATUS_STYLE[status]
                        : 'border-white/70 bg-white/60 text-slate-600'
                    }`}
                  >
                    <span>{cell.day}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-emerald-500" /> Present
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-rose-500" /> Absent
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-amber-500" /> Leave
              </span>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
