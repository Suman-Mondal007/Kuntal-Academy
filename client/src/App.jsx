import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { AnimatedBackground, ErrorBoundary } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import StudentSignupPage from './pages/StudentSignupPage';
import StudentPortal from './pages/StudentPortal';
import TeacherDashboard from './pages/TeacherDashboard';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <BrowserRouter>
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
                    <StudentPortal />
                  </ProtectedRoute>
                }
              />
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
          </BrowserRouter>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
