import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import {
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Info,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, GlassCard, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EASE_OUT = [0.22, 1, 0.36, 1];

const STATUS_META = {
  present: {
    label: 'Present',
    cell: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/70 shadow-sm shadow-emerald-500/20',
    dot: 'bg-emerald-500',
    badge: 'approved',
    tile: 'bg-emerald-50/90 border-emerald-200/80 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-400/25 dark:text-emerald-200',
  },
  absent: {
    label: 'Absent',
    cell: 'bg-gradient-to-br from-rose-500 to-red-600 text-white border-rose-400/70 shadow-sm shadow-rose-500/20',
    dot: 'bg-rose-500',
    badge: 'rejected',
    tile: 'bg-rose-50/90 border-rose-200/80 text-rose-800 dark:bg-rose-500/15 dark:border-rose-400/25 dark:text-rose-200',
  },
  leave: {
    label: 'Leave',
    cell: 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 border-amber-300/80 shadow-sm shadow-amber-500/20',
    dot: 'bg-amber-500',
    badge: 'pending',
    tile: 'bg-amber-50/90 border-amber-200/80 text-amber-900 dark:bg-amber-500/15 dark:border-amber-400/25 dark:text-amber-200',
  },
};

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function addMonths(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

function formatFullDate(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function StudentAttendancePage() {
  const prefersReducedMotion = useReducedMotion();
  const todayKey = useMemo(() => getTodayKey(), []);
  const currentMonthKey = todayKey.slice(0, 7);

  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [records, setRecords] = useState([]);
  const [monthly, setMonthly] = useState({
    present: 0,
    absent: 0,
    leave: 0,
    total: 0,
    percentage: 0,
  });
  const [overall, setOverall] = useState({
    present: 0,
    absent: 0,
    leave: 0,
    total: 0,
    percentage: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all'); // 'all' | 'present' | 'absent' | 'leave'
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.getAttendance({ month });
      const data = res.data?.data;
      setRecords(data?.records || []);
      setMonthly(
        data?.monthlySummary || {
          present: 0,
          absent: 0,
          leave: 0,
          total: 0,
          percentage: 0,
        }
      );
      setOverall(
        data?.overallSummary || {
          present: 0,
          absent: 0,
          leave: 0,
          total: 0,
          percentage: 0,
        }
      );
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

  const selectedRecord = selectedDateKey ? recordMap.get(selectedDateKey) || null : null;
  const isFutureMonth = month > currentMonthKey;

  const monthlyPercent = useMemo(() => {
    if (typeof monthly.percentage === 'number' && monthly.total > 0) {
      return Math.min(100, Math.max(0, monthly.percentage));
    }
    const denom = (monthly.present || 0) + (monthly.absent || 0);
    if (denom === 0) return 0;
    return Math.round(((monthly.present || 0) / denom) * 100);
  }, [monthly]);

  // SVG progress ring values
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clampedOverall = Math.min(100, Math.max(0, overall.percentage || 0));
  const offset = circumference - (clampedOverall / 100) * circumference;

  const toggleStatusFilter = (status) => {
    setSelectedStatusFilter((prev) => (prev === status ? 'all' : status));
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:border-blue-400/25 dark:bg-blue-500/15 dark:text-blue-300">
              <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              Attendance Tracker
            </div>
            <h1 className="mt-2 font-serif text-2xl font-bold text-slate-800 dark:text-slate-100 sm:text-3xl">
              Attendance
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Track your monthly class presence, tap any date for notes, and monitor your 75% target.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {month !== currentMonthKey && (
              <Button
                variant="outline"
                size="sm"
                icon={CalendarDays}
                onClick={() => {
                  setMonth(currentMonthKey);
                  setSelectedDateKey(todayKey);
                }}
              >
                Current Month
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={fetchAttendance}
              disabled={loading}
              className={loading ? '[&_svg]:animate-spin' : ''}
            >
              Refresh
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SkeletonCard />
            </div>
            <div className="lg:col-span-8">
              <SkeletonCard />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Overall Ring Summary */}
            <GlassCard
              strong
              rounded="3xl"
              padding="p-6"
              className="student-glass-hover flex flex-col items-center justify-between gap-5 text-center transition-shadow duration-300 hover:shadow-xl hover:shadow-blue-900/5 lg:col-span-4"
            >
              <div className="flex w-full items-center justify-between text-left">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Overall Standing
                </span>
                <Badge
                  variant={
                    overall.total === 0
                      ? 'neutral'
                      : clampedOverall < 75
                      ? 'rejected'
                      : 'approved'
                  }
                >
                  {overall.total === 0
                    ? 'No data'
                    : clampedOverall < 75
                    ? 'Below 75%'
                    : 'On Track'}
                </Badge>
              </div>

              <div className="group relative h-32 w-32 transition-transform duration-300 hover:scale-105">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                  <defs>
                    <linearGradient id="sbAttendanceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop
                        offset="0%"
                        stopColor={clampedOverall < 75 && overall.total > 0 ? '#F43F5E' : '#2563EB'}
                      />
                      <stop
                        offset="100%"
                        stopColor={clampedOverall < 75 && overall.total > 0 ? '#FB7185' : '#10B981'}
                      />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    strokeWidth="9"
                    className="fill-none stroke-blue-100/90 dark:stroke-white/10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    stroke="url(#sbAttendanceGrad)"
                    className="fill-none transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold tabular-nums text-slate-800 dark:text-slate-100">
                    {clampedOverall}%
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Overall
                  </span>
                </div>
              </div>

              {/* Interactive Monthly Tiles (click to filter calendar) */}
              <div className="grid w-full grid-cols-3 gap-2 text-xs">
                {(['present', 'absent', 'leave']).map((key) => {
                  const meta = STATUS_META[key];
                  const active = selectedStatusFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleStatusFilter(key)}
                      aria-pressed={active}
                      className={`group rounded-2xl border p-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        meta.tile
                      } ${active ? 'ring-2 ring-blue-500 shadow-sm' : 'opacity-90 hover:opacity-100'}`}
                    >
                      <p className="text-base font-extrabold tabular-nums">{monthly[key] ?? 0}</p>
                      <p className="font-semibold">{meta.label}</p>
                    </button>
                  );
                })}
              </div>

              {/* Monthly Progress Bar */}
              <div className="w-full space-y-1.5 text-left">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>{formatMonthLabel(month)} rate</span>
                  <span className="tabular-nums text-slate-700 dark:text-slate-200">
                    {monthlyPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100/80 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                    style={{ width: `${monthlyPercent}%` }}
                  />
                </div>
              </div>

              <Badge
                variant={
                  overall.total === 0
                    ? 'neutral'
                    : clampedOverall < 75
                    ? 'rejected'
                    : 'approved'
                }
                icon={GraduationCap}
                className="w-full justify-center py-1.5"
              >
                {overall.total === 0
                  ? 'No classes marked yet'
                  : `${overall.present}/${overall.total} total days present`}
              </Badge>
            </GlassCard>

            {/* Monthly Calendar */}
            <GlassCard
              strong
              rounded="3xl"
              padding="p-5 sm:p-6"
              className="student-glass-hover space-y-4 transition-shadow duration-300 hover:shadow-xl hover:shadow-blue-900/5 lg:col-span-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ChevronLeft}
                    aria-label="Previous month"
                    onClick={() => {
                      setMonth((m) => addMonths(m, -1));
                      setSelectedDateKey(null);
                    }}
                    className="transition-transform duration-200 hover:-translate-x-0.5"
                  />
                  <h2 className="min-w-[140px] text-center text-base font-bold text-slate-800 dark:text-slate-100 sm:text-lg">
                    {formatMonthLabel(month)}
                  </h2>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ChevronRight}
                    aria-label="Next month"
                    onClick={() => {
                      setMonth((m) => addMonths(m, 1));
                      setSelectedDateKey(null);
                    }}
                    className="transition-transform duration-200 hover:translate-x-0.5"
                  />
                </div>

                {selectedStatusFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedStatusFilter('all')}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Showing {STATUS_META[selectedStatusFilter]?.label} · Clear
                  </button>
                )}
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} />;
                  const status = cell.record?.status;
                  const meta = status ? STATUS_META[status] : null;
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDateKey;
                  const isDimmed =
                    selectedStatusFilter !== 'all' && status !== selectedStatusFilter;

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() =>
                        setSelectedDateKey((prev) =>
                          prev === cell.dateKey ? null : cell.dateKey
                        )
                      }
                      title={
                        meta
                          ? `${formatFullDate(cell.dateKey)}: ${meta.label}`
                          : formatFullDate(cell.dateKey)
                      }
                      className={`group relative flex aspect-square flex-col items-center justify-center rounded-2xl border text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:text-sm ${
                        meta
                          ? meta.cell
                          : 'border-white/80 bg-white/65 text-slate-700 hover:border-blue-200 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                      } ${isToday ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white/70 dark:ring-offset-slate-900' : ''} ${
                        isSelected ? 'scale-[1.03] ring-2 ring-slate-900/40 dark:ring-white/70' : ''
                      } ${isDimmed ? 'opacity-30 scale-95' : 'opacity-100'}`}
                    >
                      <span className="tabular-nums">{cell.day}</span>
                      {meta && (
                        <span
                          className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                            status === 'leave' ? 'bg-slate-900/70' : 'bg-white/90'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      {isToday && !meta && (
                        <span className="mt-0.5 text-[9px] font-extrabold uppercase text-blue-600 dark:text-blue-400">
                          Today
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Inspector */}
              <AnimatePresence mode="wait">
                {selectedDateKey && (
                  <motion.div
                    key={selectedDateKey}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100/90 bg-blue-50/65 px-4 py-3 text-xs dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Info className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          {formatFullDate(selectedDateKey)}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          {selectedRecord?.remark ||
                            selectedRecord?.note ||
                            (selectedRecord
                              ? `Marked as ${STATUS_META[selectedRecord.status]?.label || selectedRecord.status}.`
                              : isFutureMonth
                              ? 'Upcoming month — no attendance marked yet.'
                              : 'No attendance entry recorded for this date.')}
                        </p>
                      </div>
                    </div>
                    {selectedRecord?.status && STATUS_META[selectedRecord.status] && (
                      <Badge variant={STATUS_META[selectedRecord.status].badge} dot>
                        {STATUS_META[selectedRecord.status].label}
                      </Badge>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/60 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
                <div className="flex flex-wrap gap-4">
                  {(['present', 'absent', 'leave']).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleStatusFilter(key)}
                      className="inline-flex items-center gap-1.5 transition hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span className={`h-3 w-3 rounded-full ${STATUS_META[key].dot}`} />
                      {STATUS_META[key].label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-400">
                  Tip: Tap any stat tile or date to inspect
                </span>
              </div>
            </GlassCard>
          </div>
        )}
      </motion.div>
    </MotionConfig>
  );
}