import { useMemo } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogOut, MoreHorizontal, X } from 'lucide-react';
import { Avatar, Button } from '../ui';
import { teacherProfile } from '../../config/teacherProfile';
import {
  TEACHER_MOBILE_PRIMARY_PATHS,
  TEACHER_NAV_ITEMS,
} from '../../navigation/teacherNav';
import { cn } from '../../utils/cn';
import { TAP_SPRING } from '../../utils/studentMotion';

export default function TeacherBottomNav({ moreOpen, setMoreOpen, onLogoutClick, badges = {} }) {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const primaryItems = useMemo(
    () => TEACHER_NAV_ITEMS.filter((i) => TEACHER_MOBILE_PRIMARY_PATHS.includes(i.to)),
    []
  );
  const moreItems = useMemo(
    () => TEACHER_NAV_ITEMS.filter((i) => !TEACHER_MOBILE_PRIMARY_PATHS.includes(i.to)),
    []
  );

  const isMoreActive = moreItems.some((item) => location.pathname.startsWith(item.to));

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/70 bg-white/85 backdrop-blur-xl shadow-[0_-6px_24px_rgba(37,99,235,0.08)] lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5 px-1 py-1.5">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {({ isActive }) => (
                  <motion.div
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                    transition={TAP_SPRING}
                    className={cn(
                      'flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors',
                      isActive
                        ? 'bg-blue-100/90 text-blue-700'
                        : 'text-slate-500 active:bg-blue-50/70 hover:text-slate-800'
                    )}
                  >
                    <Icon
                      className={cn('h-5 w-5', isActive && 'student-tab-bounce')}
                      aria-hidden="true"
                    />
                    <span className="truncate max-w-full">{item.shortLabel}</span>
                  </motion.div>
                )}
              </NavLink>
            );
          })}

          <motion.button
            type="button"
            whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
            transition={TAP_SPRING}
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-label="More navigation options"
            className={cn(
              'flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors',
              isMoreActive || moreOpen
                ? 'bg-blue-100/90 text-blue-700'
                : 'text-slate-500 active:bg-blue-50/70 hover:text-slate-800'
            )}
          >
            <MoreHorizontal
              className={cn('h-5 w-5', (isMoreActive || moreOpen) && 'student-tab-bounce')}
              aria-hidden="true"
            />
            <span>More</span>
          </motion.button>
        </div>
      </nav>

      {/* Mobile "More" Glass Bottom Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <div className="fixed inset-0 z-50 flex items-end lg:hidden" role="presentation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="More teacher portal sections"
              initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="glass-card-strong relative z-10 max-h-[82vh] w-full overflow-y-auto rounded-t-3xl p-5 shadow-glass-lg"
              style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-300/80" />
              <div className="mb-4 flex items-center justify-between">
                <Link
                  to="/teacher/settings"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 min-w-0 pr-2"
                >
                  <Avatar name={teacherProfile.name} src={teacherProfile.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {teacherProfile.name}
                    </p>
                    <p className="text-xs font-medium text-indigo-600">Teacher Portal</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {moreItems.map((item) => {
                  const Icon = item.icon;
                  const badgeCount = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'student-tile-hover flex min-h-[50px] items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-colors',
                          isActive
                            ? 'border-blue-200 bg-blue-100/90 text-blue-700'
                            : 'border-white/70 bg-white/70 text-slate-700 hover:bg-blue-50'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badgeCount > 0 && (
                        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                          {badgeCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70">
                <Button
                  variant="outline"
                  fullWidth
                  icon={LogOut}
                  onClick={() => {
                    setMoreOpen(false);
                    onLogoutClick();
                  }}
                >
                  Logout
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
