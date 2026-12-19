import { lazy, Suspense } from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { SkeletonCard } from '../components/ui';

const StudentLayout = lazy(() => import('../layouts/StudentLayout'));
const StudentDashboard = lazy(() => import('../pages/student/StudentDashboard'));
const StudentProfilePage = lazy(() => import('../pages/student/StudentProfilePage'));
const StudentNoticesPage = lazy(() => import('../pages/student/StudentNoticesPage'));
const StudentDoubtsPage = lazy(() => import('../pages/student/StudentDoubtsPage'));
const StudentNotesPage = lazy(() => import('../pages/student/StudentNotesPage'));
const StudentSyllabusPage = lazy(() => import('../pages/student/StudentSyllabusPage'));
const StudentAttendancePage = lazy(() => import('../pages/student/StudentAttendancePage'));
const StudentClassesPage = lazy(() => import('../pages/student/StudentClassesPage'));
const StudentHomeworkPage = lazy(() => import('../pages/student/StudentHomeworkPage'));
const StudentTestsPage = lazy(() => import('../pages/student/StudentTestsPage'));
const StudentResultsPage = lazy(() => import('../pages/student/StudentResultsPage'));
const StudentFeesPage = lazy(() => import('../pages/student/StudentFeesPage'));
const StudentFeedbackPage = lazy(() => import('../pages/student/StudentFeedbackPage'));

function StudentRouteFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-5">
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

const wrap = (node) => <Suspense fallback={<StudentRouteFallback />}>{node}</Suspense>;

export const studentRoutes = (
  <Route
    path="/student"
    element={
      <ProtectedRoute allowedRole="student">
        {wrap(<StudentLayout />)}
      </ProtectedRoute>
    }
  >
    <Route index element={wrap(<StudentDashboard />)} />
    <Route path="profile" element={wrap(<StudentProfilePage />)} />
    <Route path="classes" element={wrap(<StudentClassesPage />)} />
    <Route path="doubts" element={wrap(<StudentDoubtsPage />)} />
    <Route path="notes" element={wrap(<StudentNotesPage />)} />
    <Route path="syllabus" element={wrap(<StudentSyllabusPage />)} />
    <Route path="homework" element={wrap(<StudentHomeworkPage />)} />
    <Route path="tests" element={wrap(<StudentTestsPage />)} />
    <Route path="results" element={wrap(<StudentResultsPage />)} />
    <Route path="attendance" element={wrap(<StudentAttendancePage />)} />
    <Route path="fees" element={wrap(<StudentFeesPage />)} />
    <Route path="notices" element={wrap(<StudentNoticesPage />)} />
    <Route path="feedback" element={wrap(<StudentFeedbackPage />)} />
  </Route>
);
