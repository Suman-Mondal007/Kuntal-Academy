import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ArrowUp } from 'lucide-react';
import { ConfirmDialog } from '../components/ui';
import TeacherSidebar from '../components/teacher/TeacherSidebar';
import TeacherHeader from '../components/teacher/TeacherHeader';
import TeacherBottomNav from '../components/teacher/TeacherBottomNav';
import { TEACHER_NAV_ITEMS } from '../navigation/teacherNav';
import { useAuth } from '../context/AuthContext';
import { teacherApi } from '../services/teacherApi';
import { EASE_OUT } from '../utils/studentMotion';

export default function TeacherLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  // Fetch pending admissions badge count
  useEffect(() => {
    let active = true;
    const loadStats = () => {
      teacherApi
        .getStats()
        .then((res) => {
          if (active) setPendingCount(res.data?.data?.pending || 0);
        })
        .catch(() => {});
    };
    loadStats();
    const id = setInterval(loadStats, 60000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [location.pathname]);

  // Smooth scroll to top on route change
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [location.pathname, prefersReducedMotion]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeItem = useMemo(() => {
    if (location.pathname === '/teacher' || location.pathname === '/teacher/') {
      return TEACHER_NAV_ITEMS[0];
    }
    return (
      TEACHER_NAV_ITEMS.find((item) => !item.end && location.pathname.startsWith(item.to)) ||
      TEACHER_NAV_ITEMS[0]
    );
  }, [location.pathname]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.success('Logged out safely.');
      navigate('/');
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  const badges = { pending: pendingCount };

  return (
    <div className="student-portal min-h-screen w-full overflow-x-hidden flex flex-col lg:flex-row">
      <TeacherSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        badges={badges}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TeacherHeader
          pageTitle={activeItem.label}
          pendingCount={pendingCount}
          onLogoutClick={() => setLogoutOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pt-7 lg:px-8 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Back to top button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            onClick={() =>
              window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
            }
            aria-label="Back to top"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 10 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.05 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
            className="glass-card-strong fixed bottom-24 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-blue-200/80 text-blue-700 shadow-glass-lg hover:bg-white lg:bottom-6 lg:right-6"
          >
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>

      <TeacherBottomNav
        moreOpen={moreOpen}
        setMoreOpen={setMoreOpen}
        onLogoutClick={() => setLogoutOpen(true)}
        badges={badges}
      />

      <ConfirmDialog
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
        variant="danger"
        title="Log out of Teacher Portal?"
        description="You will be returned to the home page and need to sign in again."
        confirmLabel="Logout"
        cancelLabel="Stay signed in"
      />
    </div>
  );
}
