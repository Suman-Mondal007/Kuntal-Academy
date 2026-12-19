import { Link, NavLink } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Avatar, Logo } from '../ui';
import { teacherProfile } from '../../config/teacherProfile';
import { TEACHER_NAV_ITEMS } from '../../navigation/teacherNav';
import { cn } from '../../utils/cn';

export default function TeacherSidebar({ collapsed, onToggleCollapse, badges = {} }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <aside
      aria-label="Teacher portal navigation"
      className={cn(
        'hidden lg:flex lg:flex-col h-full shrink-0 overflow-hidden',
        'border-r border-white/60 bg-white/60 backdrop-blur-xl shadow-[4px_0_24px_rgba(37,99,235,0.05)]',
        'transition-all duration-300 z-30',
        collapsed ? 'w-[84px]' : 'w-[264px]'
      )}
    >
      {/* Brand + Collapse */}
      <div
        className={cn(
          'flex h-[72px] shrink-0 items-center border-b border-white/60 px-4',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        {!collapsed && <Logo to="/teacher" size="sm" />}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-slate-600 shadow-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav Links (independent scroll) */}
      <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-1">
        {TEACHER_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badgeCount = item.badgeKey ? badges[item.badgeKey] || 0 : 0;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex min-h-[44px] items-center overflow-hidden rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-200',
                  collapsed ? 'justify-center' : 'gap-3',
                  isActive ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {!isActive && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -z-10 -translate-x-2 rounded-xl bg-blue-50/85 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="teacher-sidebar-active"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 -z-10 rounded-xl bg-blue-100/90 ring-1 ring-blue-200/80 shadow-sm"
                    />
                  )}
                  <Icon
                    className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.label}</span>
                  )}
                  {!collapsed && badgeCount > 0 && (
                    <span className="ml-auto inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )}
                  {collapsed && badgeCount > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Teacher Mini Profile Footer (pinned at bottom) */}
      <div className="shrink-0 border-t border-white/60 p-3">
        <Link
          to="/teacher/settings"
          title={collapsed ? 'Teacher Settings' : undefined}
          className={cn(
            'student-tile-hover flex items-center rounded-2xl bg-white/70 border border-white/80 p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
            collapsed ? 'justify-center' : 'gap-3'
          )}
        >
          <div className="student-avatar-glow rounded-full shrink-0">
            <Avatar name={teacherProfile.name} src={teacherProfile.photoUrl} size="sm" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-800">{teacherProfile.name}</p>
              <p className="truncate text-xs font-medium text-indigo-600">Teacher Portal</p>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
}
