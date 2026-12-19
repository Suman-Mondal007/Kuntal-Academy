import { useState } from 'react';
import toast from 'react-hot-toast';
import { BarChart3, Download, Printer } from 'lucide-react';
import { Button, GlassCard, Input, Select } from '../../components/ui';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';

function downloadCsv(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TeacherReportsPage() {
  const [cls, setCls] = useState('10');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [busy, setBusy] = useState('');

  const exportAttendance = async () => {
    setBusy('attendance');
    try {
      const res = await teacherApi.getAttendanceReport({ class: cls, month });
      const report = res.data?.data?.report || [];
      downloadCsv(
        `Attendance_Class${cls}_${month}.csv`,
        ['Student', 'Mobile', 'Present', 'Absent', 'Leave', 'Total', 'Percentage'],
        report.map((r) => [
          r.student.name,
          r.student.mobile,
          r.present,
          r.absent,
          r.leave,
          r.total,
          r.percentage === null ? 'N/A' : `${r.percentage}%`,
        ])
      );
      toast.success('Attendance report downloaded.');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Export failed.'));
    } finally {
      setBusy('');
    }
  };

  const exportStudents = async () => {
    setBusy('students');
    try {
      const res = await teacherApi.listStudents({ status: 'approved', class: 'all', limit: 100 });
      const students = res.data?.data?.students || [];
      downloadCsv(
        `Class_Strength_${new Date().toISOString().slice(0, 10)}.csv`,
        ['Name', 'Class', 'Gender', 'School', 'Father', 'Mobile', 'Email', 'Fees Due'],
        students.map((s) => [s.name, `Class ${s.class}`, s.gender, s.schoolName, s.fatherName, s.mobile, s.email, s.feeDue || 0])
      );
      toast.success('Student strength report downloaded.');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Export failed.'));
    } finally {
      setBusy('');
    }
  };

  const exportFees = async () => {
    setBusy('fees');
    try {
      const res = await teacherApi.listFees();
      const records = res.data?.data?.records || [];
      downloadCsv(
        `Fees_Report_${new Date().toISOString().slice(0, 10)}.csv`,
        ['Student', 'Class', 'Invoice', 'Amount Due', 'Paid', 'Balance', 'Status', 'Due Date'],
        records.map((r) => [
          r.student?.name || '',
          `Class ${r.class}`,
          r.title,
          r.amountDue,
          r.amountPaid,
          Math.max(0, r.amountDue - r.amountPaid),
          r.status,
          new Date(r.dueDate).toISOString().slice(0, 10),
        ])
      );
      toast.success('Fees report downloaded.');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Export failed.'));
    } finally {
      setBusy('');
    }
  };

  const exportResults = async () => {
    setBusy('results');
    try {
      const res = await teacherApi.listResults();
      const results = res.data?.data?.results || [];
      downloadCsv(
        `Results_Report_${new Date().toISOString().slice(0, 10)}.csv`,
        ['Student', 'Class', 'Exam', 'Date', 'Obtained', 'Max', 'Percentage', 'Grade'],
        results.map((r) => [
          r.student?.name || '',
          `Class ${r.class}`,
          r.examName,
          new Date(r.examDate).toISOString().slice(0, 10),
          r.totalObtained,
          r.totalMax,
          `${r.percentage}%`,
          r.grade,
        ])
      );
      toast.success('Results report downloaded.');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Export failed.'));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Reports &amp; Exports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Export attendance, fees, results, and student strength CSV reports.
          </p>
        </div>
        <Button variant="outline" icon={Printer} onClick={() => window.print()}>
          Print Page
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <GlassCard strong className="space-y-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-800">Monthly Attendance Report</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Class"
              value={cls}
              onChange={(e) => setCls(e.target.value)}
              options={Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `Class ${i + 1}` }))}
            />
            <Input label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <Button icon={Download} loading={busy === 'attendance'} onClick={exportAttendance} fullWidth>
            Export Attendance CSV
          </Button>
        </GlassCard>

        <GlassCard strong className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">Student Strength Report</h2>
            <p className="mt-1 text-xs text-slate-500">
              All approved students across Class 1 to 10 with contact details and pending fee balances.
            </p>
          </div>
          <Button icon={Download} loading={busy === 'students'} onClick={exportStudents} fullWidth>
            Export Strength CSV
          </Button>
        </GlassCard>

        <GlassCard strong className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">Fees &amp; Dues Report</h2>
            <p className="mt-1 text-xs text-slate-500">
              Complete invoice breakdown with collected amounts, pending balances, and due dates.
            </p>
          </div>
          <Button icon={Download} loading={busy === 'fees'} onClick={exportFees} fullWidth>
            Export Fees CSV
          </Button>
        </GlassCard>

        <GlassCard strong className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">Exam Results Report</h2>
            <p className="mt-1 text-xs text-slate-500">
              Export all published exam results with total scores, percentages, and grades.
            </p>
          </div>
          <Button icon={Download} loading={busy === 'results'} onClick={exportResults} fullWidth>
            Export Results CSV
          </Button>
        </GlassCard>
      </div>
    </div>
  );
}
