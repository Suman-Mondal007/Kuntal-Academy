import { lazy, Suspense } from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { SkeletonCard } from '../components/ui';

const TeacherLayout = lazy(() => import('../layouts/TeacherLayout'));
const TeacherOverviewPage = lazy(() => import('../pages/teacher/TeacherOverviewPage'));
const TeacherStudentsPage = lazy(() => import('../pages/teacher/TeacherStudentsPage'));
const TeacherAttendancePage = lazy(() => import('../pages/teacher/TeacherAttendancePage'));
const TeacherNotesPage = lazy(() => import('../pages/teacher/TeacherNotesPage'));
const TeacherSyllabusPage = lazy(() => import('../pages/teacher/TeacherSyllabusPage'));
const TeacherExamsPage = lazy(() => import('../pages/teacher/TeacherExamsPage'));
const TeacherResultsPage = lazy(() => import('../pages/teacher/TeacherResultsPage'));
const TeacherHomeworkPage = lazy(() => import('../pages/teacher/TeacherHomeworkPage'));
const TeacherSchedulePage = lazy(() => import('../pages/teacher/TeacherSchedulePage'));
const TeacherFeesPage = lazy(() => import('../pages/teacher/TeacherFeesPage'));
const TeacherRequestsPage = lazy(() => import('../pages/teacher/TeacherRequestsPage'));
const TeacherReportsPage = lazy(() => import('../pages/teacher/TeacherReportsPage'));
const TeacherDashboard = lazy(() => import('../pages/TeacherDashboard'));
const TeacherDoubtsPanel = lazy(() => import('../components/teacher/TeacherDoubtsPanel'));
const TeacherNoticesPanel = lazy(() => import('../components/teacher/TeacherNoticesPanel'));
const TeacherSettingsPage = lazy(() => import('../pages/teacher/TeacherSettingsPage'));
const TeacherFeedbackPage = lazy(() => import('../pages/teacher/TeacherFeedbackPage'));

function TeacherRouteFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 space-y-5">
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

const wrap = (node) => <Suspense fallback={<TeacherRouteFallback />}>{node}</Suspense>;

export const teacherRoutes = (
  <Route
    path="/teacher"
    element={
      <ProtectedRoute allowedRole="teacher">
        {wrap(<TeacherLayout />)}
      </ProtectedRoute>
    }
  >
    <Route index element={wrap(<TeacherOverviewPage />)} />
    <Route path="admissions" element={wrap(<TeacherDashboard embedded />)} />
    <Route path="students" element={wrap(<TeacherStudentsPage />)} />
    <Route path="attendance" element={wrap(<TeacherAttendancePage />)} />
    <Route path="doubts" element={wrap(<TeacherDoubtsPanel />)} />
    <Route path="notes" element={wrap(<TeacherNotesPage />)} />
    <Route path="syllabus" element={wrap(<TeacherSyllabusPage />)} />
    <Route path="exams" element={wrap(<TeacherExamsPage />)} />
    <Route path="results" element={wrap(<TeacherResultsPage />)} />
    <Route path="homework" element={wrap(<TeacherHomeworkPage />)} />
    <Route path="schedule" element={wrap(<TeacherSchedulePage />)} />
    <Route path="fees" element={wrap(<TeacherFeesPage />)} />
    <Route path="notices" element={wrap(<TeacherNoticesPanel />)} />
    <Route path="requests" element={wrap(<TeacherRequestsPage />)} />
    <Route path="feedback" element={wrap(<TeacherFeedbackPage />)} />
    <Route path="reports" element={wrap(<TeacherReportsPage />)} />
    <Route path="settings" element={wrap(<TeacherSettingsPage />)} />
  </Route>
);
