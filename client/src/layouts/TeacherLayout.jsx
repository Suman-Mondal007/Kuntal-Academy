import { useEffect, useMemo, useRef, useState } from 'react';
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
import { ScrollContainerProvider } from '../context/ScrollContainerContext';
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
  const [unreadFeedbackCount, setUnreadFeedbackCount] = useState(0);
  const mainRef = useRef(null);

  // Fetch pending admissions & unread feedback badge counts
  useEffect(() => {
    let active = true;
    const loadStats = () => {
      teacherApi
        .getStats()
        .then((res) => {
          if (active) setPendingCount(res.data?.data?.pending || 0);
        })
        .catch(() => {});
      teacherApi
        .getFeedbackStats()
        .then((res) => {
          if (active) setUnreadFeedbackCount(res.data?.data?.unreadCount || 0);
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

  // Smooth scroll <main> to top on route change
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    el.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [location.pathname, prefersReducedMotion]);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const onScroll = () => setShowBackToTop(el.scrollTop > 300);
    el.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Lock <main> scroll while bottom sheet or confirm dialog is open
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    if (moreOpen || logoutOpen) {
      const prev = el.style.overflowY;
      el.style.overflowY = 'hidden';
      return () => {
        el.style.overflowY = prev;
      };
    }
  }, [moreOpen, logoutOpen]);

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

  const badges = { pending: pendingCount, unreadFeedback: unreadFeedbackCount };

  return (
    <div className="student-portal h-dvh w-full overflow-hidden flex">
      <TeacherSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        badges={badges}
      />

      <div className="flex min-w-0 min-h-0 flex-1 flex-col overflow-hidden">
        <TeacherHeader
          pageTitle={activeItem.label}
          pendingCount={pendingCount}
          onLogoutClick={() => setLogoutOpen(true)}
        />

        <main
          ref={mainRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth [scrollbar-gutter:stable]"
          style={{ paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <ScrollContainerProvider scrollRef={mainRef}>
            <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-10">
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
            </div>
          </ScrollContainerProvider>
        </main>
      </div>

      {/* Back to top button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            onClick={() =>
              mainRef.current?.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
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
