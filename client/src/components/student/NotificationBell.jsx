import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import { api } from '../../services/api';

function timeAgo(dateVal) {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/student/notifications');
      setItems(res.data?.data?.notifications || []);
      setUnreadCount(res.data?.data?.unreadCount || 0);
    } catch {
      // Keep quiet on background poll
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(true);
    const id = setInterval(() => fetchNotifications(true), 60000);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) fetchNotifications(false);
  };

  const handleMarkRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await api.patch(`/student/notifications/${notif._id}/read`);
        setItems((prev) => prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setOpen(false);
      if (notif.link) navigate(notif.link);
    } catch {
      toast.error('Could not update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/student/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Could not mark all as read.');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className="student-bell-btn relative flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-white/75 text-slate-700 shadow-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
      >
        <Bell className="student-bell-icon h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            role="region"
            aria-label="Notifications dropdown"
            className="glass-card-strong fixed left-3 right-3 top-[68px] z-50 rounded-2xl shadow-glass-lg sm:absolute sm:left-auto sm:right-0 sm:top-[52px] sm:w-[340px]"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-slate-800">Notifications</p>
                <p className="text-[11px] text-slate-500">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
              {loading && items.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">Loading...</div>
              ) : items.length === 0 ? (
                <div className="p-6 text-center">
                  <Bell className="mx-auto mb-2 h-7 w-7 text-slate-300" aria-hidden="true" />
                  <p className="text-sm font-semibold text-slate-700">No notifications yet</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Notices and teacher replies will appear here.
                  </p>
                </div>
              ) : (
                items.map((notif) => (
                  <button
                    key={notif._id}
                    type="button"
                    onClick={() => handleMarkRead(notif)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-blue-50/60 ${
                      notif.isRead ? 'opacity-75' : 'bg-blue-50/40'
                    }`}
                  >
                    <span className="mt-1.5 shrink-0">
                      {!notif.isRead ? (
                        <Circle className="h-2.5 w-2.5 fill-blue-600 text-blue-600" />
                      ) : (
                        <span className="block h-2.5 w-2.5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 line-clamp-1">{notif.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{notif.message}</p>
                      <p className="mt-1 text-[10px] font-medium text-slate-400">
                        {timeAgo(notif.createdAt)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
