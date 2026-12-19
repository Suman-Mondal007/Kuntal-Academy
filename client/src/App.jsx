import { BrowserRouter, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { AnimatedBackground, ErrorBoundary } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { publicRoutes } from './routes/publicRoutes';
import { studentRoutes } from './routes/studentRoutes';
import { teacherRoutes } from './routes/teacherRoutes';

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
                {publicRoutes}
                {studentRoutes}
                {teacherRoutes}
              </Routes>
            </ThemeProvider>
          </BrowserRouter>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
