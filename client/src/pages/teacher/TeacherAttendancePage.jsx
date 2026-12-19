import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CheckCheck,
  ClipboardCheck,
  Download,
  Save,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Input,
  SkeletonCard,
} from '../../components/ui';
import ClassFilter from '../../components/common/ClassFilter';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';

const STATUS_OPTIONS = [
  { value: 'present', label: 'P', full: 'Present', activeClass: 'bg-emerald-500 text-white border-emerald-500' },
  { value: 'absent', label: 'A', full: 'Absent', activeClass: 'bg-rose-500 text-white border-rose-500' },
  { value: 'leave', label: 'L', full: 'Leave', activeClass: 'bg-amber-500 text-white border-amber-500' },
];

export default function TeacherAttendancePage() {
  const [searchParams] = useSearchParams();
  const initialClass = searchParams.get('class');
  const [selectedClass, setSelectedClass] = useState(
    initialClass && initialClass !== 'all' ? initialClass : '1'
  );
  const [tab, setTab] = useState('mark'); // 'mark' | 'report'
  const [dateKey, setDateKey] = useState(() => new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const [sheet, setSheet] = useState([]);
  const [loadingSheet, setLoadingSheet] = useState(true);
  const [saving, setSaving] = useState(false);

  const [report, setReport] = useState([]);
  const [loadingReport, setLoadingReport] = useState(false);

  const fetchSheet = useCallback(async () => {
    setLoadingSheet(true);
    try {
      const cls = selectedClass === 'all' ? '1' : selectedClass;
      const res = await teacherApi.getAttendanceSheet({ class: cls, dateKey });
      setSheet(res.data?.data?.sheet || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load attendance sheet.'));
    } finally {
      setLoadingSheet(false);
    }
  }, [selectedClass, dateKey]);

  const fetchReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const cls = selectedClass === 'all' ? '1' : selectedClass;
      const res = await teacherApi.getAttendanceReport({ class: cls, month });
      setReport(res.data?.data?.report || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load monthly report.'));
    } finally {
      setLoadingReport(false);
    }
  }, [selectedClass, month]);

  useEffect(() => {
    if (tab === 'mark') fetchSheet();
    else fetchReport();
  }, [tab, fetchSheet, fetchReport]);

  const updateRowStatus = (studentId, status) => {
    setSheet((prev) =>
      prev.map((row) => (row.student._id === studentId ? { ...row, status } : row))
    );
  };

  const updateRowNote = (studentId, note) => {
    setSheet((prev) =>
      prev.map((row) => (row.student._id === studentId ? { ...row, note } : row))
    );
  };

  const markAllPresent = () => {
    setSheet((prev) => prev.map((row) => ({ ...row, status: 'present' })));
    toast.success('All students set to Present.');
  };

  const handleSave = async () => {
    if (sheet.length === 0) return;
    setSaving(true);
    try {
      const cls = Number(selectedClass === 'all' ? 1 : selectedClass);
      const res = await teacherApi.markAttendance({
        class: cls,
        dateKey,
        records: sheet.map((row) => ({
          studentId: row.student._id,
          status: row.status,
          note: row.note || '',
        })),
      });
      toast.success(res.data?.message || 'Attendance saved!');
      fetchSheet();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save attendance.'));
    } finally {
      setSaving(false);
    }
  };

  const exportReportCsv = () => {
    const headers = ['Student', 'Mobile', 'Present', 'Absent', 'Leave', 'Total Days', 'Percentage'];
    const rows = report.map((r) => [
      r.student.name,
      r.student.mobile,
      r.present,
      r.absent,
      r.leave,
      r.total,
      r.percentage === null ? 'N/A' : `${r.percentage}%`,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Attendance_Class${selectedClass}_${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeClassNum = selectedClass === 'all' ? '1' : selectedClass;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mark daily class attendance or review monthly percentage reports.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-2xl border border-blue-100 bg-white/70 p-1.5">
          {[
            { id: 'mark', label: 'Daily Mark' },
            { id: 'report', label: 'Monthly Report' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] rounded-xl px-4 text-xs font-bold transition-all ${
                tab === t.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-blue-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <ClassFilter
            value={activeClassNum}
            onChange={(val) => setSelectedClass(val === 'all' ? '1' : val)}
          />
          {tab === 'mark' ? (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="date"
                aria-label="Attendance date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-44"
              />
              <Button variant="outline" size="sm" icon={CheckCheck} onClick={markAllPresent}>
                Mark all present
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="month"
                aria-label="Report month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-44"
              />
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                disabled={report.length === 0}
                onClick={exportReportCsv}
              >
                Export CSV
              </Button>
            </div>
          )}
        </div>

        {tab === 'mark' ? (
          loadingSheet ? (
            <div className="space-y-3">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : sheet.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title={`No approved students in Class ${activeClassNum}`}
              description="Approve students in Admissions or select another class."
            />
          ) : (
            <div className="space-y-3">
              {sheet.map((row) => (
                <div
                  key={row.student._id}
                  className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={row.student.name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{row.student.name}</p>
                      <p className="text-xs text-slate-500">{row.student.mobile}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex gap-1.5">
                      {STATUS_OPTIONS.map((opt) => {
                        const active = row.status === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateRowStatus(row.student._id, opt.value)}
                            title={opt.full}
                            className={`min-h-[40px] min-w-[44px] rounded-xl border px-3 text-xs font-bold transition-all ${
                              active
                                ? opt.activeClass
                                : 'border-slate-200 bg-white/80 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      placeholder="Remark (optional)"
                      value={row.note || ''}
                      onChange={(e) => updateRowNote(row.student._id, e.target.value)}
                      className="min-h-[40px] rounded-xl border border-slate-200 bg-white/80 px-3 text-xs text-slate-700 placeholder:text-slate-400 sm:w-44 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              ))}

              <div className="flex justify-end pt-2">
                <Button icon={Save} size="lg" loading={saving} onClick={handleSave}>
                  Save Attendance
                </Button>
              </div>
            </div>
          )
        ) : loadingReport ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : report.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title={`No attendance records for Class ${activeClassNum}`}
            description="Mark daily attendance first to generate the monthly report."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/70 bg-white/55">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-blue-50/50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3 text-center">Present</th>
                  <th className="px-4 py-3 text-center">Absent</th>
                  <th className="px-4 py-3 text-center">Leave</th>
                  <th className="px-4 py-3 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.map((r) => (
                  <tr
                    key={r.student._id}
                    className={r.lowAttendance ? 'bg-rose-50/50' : 'hover:bg-blue-50/30'}
                  >
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800">{r.student.name}</p>
                      <p className="text-xs text-slate-500">{r.student.mobile}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                      {r.present}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-rose-600">{r.absent}</td>
                    <td className="px-4 py-3 text-center font-semibold text-amber-600">{r.leave}</td>
                    <td className="px-4 py-3 text-right">
                      {r.percentage === null ? (
                        <Badge variant="neutral">No data</Badge>
                      ) : r.lowAttendance ? (
                        <Badge variant="rejected" icon={AlertTriangle}>
                          {r.percentage}% (Low)
                        </Badge>
                      ) : (
                        <Badge variant="approved">{r.percentage}%</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
