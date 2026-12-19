import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Search, Settings } from 'lucide-react';
import { Badge, Logo } from '../ui';
import PortalControls from '../ui/PortalControls';

export default function TeacherHeader({
  pageTitle = 'Dashboard',
  pendingCount = 0,
  onLogoutClick,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/teacher/students?search=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 sm:h-[72px] items-center justify-between gap-2 border-b border-white/60 bg-white/70 px-3 sm:px-6 lg:px-8 backdrop-blur-xl shadow-[0_4px_24px_rgba(37,99,235,0.05)]">
      {/* Left: Mobile Logo / Desktop Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="lg:hidden">
          <Logo to="/teacher" size="sm" />
        </div>
        <div className="hidden lg:flex items-center gap-3 min-w-0">
          <h2 className="truncate font-serif text-xl font-bold text-slate-800">{pageTitle}</h2>
          <Badge variant="indigo">Teacher</Badge>
        </div>
      </div>

      {/* Center: Global Search (md+) */}
      <form
        onSubmit={handleGlobalSearch}
        className="hidden md:flex flex-1 max-w-xs lg:max-w-sm mx-2"
        role="search"
      >
        <div className="relative w-full">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students..."
            aria-label="Global student search"
            className="min-h-[40px] w-full rounded-xl border border-white/70 bg-white/70 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 transition-all focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </form>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <PortalControls />

        <Link
          to="/teacher/admissions"
          aria-label={`Pending admissions: ${pendingCount}`}
          title="Pending Admissions"
          className="student-bell-btn relative flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-white/75 text-slate-700 shadow-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
        >
          <Bell className="student-bell-icon h-5 w-5" aria-hidden="true" />
          {pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {pendingCount > 99 ? '99+' : pendingCount}
            </span>
          )}
        </Link>

        <Link
          to="/teacher/settings"
          aria-label="Teacher settings"
          title="Settings"
          className="group flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-white/75 text-slate-700 shadow-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
        >
          <Settings
            className="h-5 w-5 transition-transform duration-300 group-hover:rotate-90"
            aria-hidden="true"
          />
        </Link>

        <button
          type="button"
          onClick={onLogoutClick}
          aria-label="Logout"
          className="group flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-xl border border-blue-200/80 bg-white/70 px-2.5 sm:px-3.5 text-sm font-semibold text-blue-700 shadow-sm transition-all duration-200 hover:bg-blue-50 active:scale-95"
        >
          <LogOut
            className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
