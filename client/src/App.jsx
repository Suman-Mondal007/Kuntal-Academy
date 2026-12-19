import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { AnimatedBackground, ErrorBoundary, SkeletonCard } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import StudentSignupPage from './pages/StudentSignupPage';
import TeacherDashboard from './pages/TeacherDashboard';
import NotFoundPage from './pages/NotFoundPage';

const StudentLayout = lazy(() => import('./components/student/StudentLayout'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentProfilePage = lazy(() => import('./pages/student/StudentProfilePage'));
const StudentComingSoon = lazy(() => import('./pages/student/StudentComingSoon'));
const StudentNoticesPage = lazy(() => import('./pages/student/StudentNoticesPage'));
const StudentDoubtsPage = lazy(() => import('./pages/student/StudentDoubtsPage'));

function StudentRouteFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-5">
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <BrowserRouter>
            <ThemeProvider>
            <AnimatedBackground />
            <Toaster
              position="top-center"
              toastOptions={{
                duration: 3800,
                style: {
                  background: 'rgba(255, 255, 255, 0.92)',
                  backdropFilter: 'blur(16px)',
                  color: '#1E293B',
                  border: '1px solid rgba(255, 255, 255, 0.8)',
                  borderRadius: '14px',
                  boxShadow: '0 10px 30px rgba(37, 99, 235, 0.14)',
                  fontSize: '14px',
                  fontWeight: 600,
                },
              }}
            />
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/signup" element={<StudentSignupPage />} />
              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRole="student">
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentLayout />
                    </Suspense>
                  </ProtectedRoute>
                }
              >
                <Route
                  index
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentDashboard />
                    </Suspense>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentProfilePage />
                    </Suspense>
                  }
                />
                <Route
                  path="classes"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="classes"
                        title="Class Schedule"
                        description="Your weekly timetable, batch timings, and online class join links will appear here soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="doubts"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentDoubtsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="notes"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="notes"
                        title="Notes & Study Material"
                        description="Chapter-wise PDFs, worksheets, and reference links uploaded by your teacher will appear here soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="homework"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="homework"
                        title="Homework"
                        description="View upcoming assignments, due dates, submissions, and teacher remarks — coming soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="tests"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="tests"
                        title="Mock Tests"
                        description="Practice MCQ tests with live timers, instant scoring, and detailed answer reviews — coming soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="results"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="results"
                        title="Results"
                        description="Track exam marks, subject-wise charts, grades, and progress trends over time — coming soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="attendance"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="attendance"
                        title="Attendance"
                        description="Your monthly attendance calendar and overall percentage summary will appear here soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="fees"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentComingSoon
                        moduleKey="fees"
                        title="Fees & Payments"
                        description="View current dues, fee structure, payment history, and printable receipts — coming soon."
                      />
                    </Suspense>
                  }
                />
                <Route
                  path="notices"
                  element={
                    <Suspense fallback={<StudentRouteFallback />}>
                      <StudentNoticesPage />
                    </Suspense>
                  }
                />
              </Route>
              <Route
                path="/teacher"
                element={
                  <ProtectedRoute allowedRole="teacher">
                    <TeacherDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </ThemeProvider>
          </BrowserRouter>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
