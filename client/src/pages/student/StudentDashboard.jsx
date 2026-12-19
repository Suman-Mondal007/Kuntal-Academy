import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  HelpCircle,
  Pin,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { Avatar, Badge, Button, EmptyState, GlassCard, StatCard } from '../../components/ui';
import MentorCard from '../../components/student/MentorCard';
import { useAuth } from '../../context/AuthContext';
import { teacherProfile } from '../../config/teacherProfile';
import { api } from '../../services/api';
import {
  getFadeUpItem,
  getScrollRevealProps,
  getStaggerContainer,
  TAP_SPRING,
} from '../../utils/studentMotion';

const KOLKATA_TZ = 'Asia/Kolkata';

function getKolkataClock() {
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: KOLKATA_TZ,
    }).format(now)
  );

  let greeting = 'Good evening';
  if (hour >= 4 && hour < 12) greeting = 'Good morning';
  else if (hour >= 12 && hour < 17) greeting = 'Good afternoon';

  const datePart = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: KOLKATA_TZ,
  }).format(now);

  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: KOLKATA_TZ,
  }).format(now);

  return {
    greeting,
    formatted: `${datePart} · ${timePart}`,
  };
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  const parsed = new Date(dateVal);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: KOLKATA_TZ,
  });
}

const QUICK_ACTIONS = [
  {
    label: 'Ask a Doubt',
    to: '/student/doubts',
    icon: HelpCircle,
    tone: 'bg-blue-50 text-blue-600 ring-blue-100',
  },
  {
    label: 'Notes',
    to: '/student/notes',
    icon: FileText,
    tone: 'bg-sky-50 text-sky-600 ring-sky-100',
  },
  {
    label: 'Mock Test',
    to: '/student/tests',
    icon: BookOpenCheck,
    tone: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
  },
  {
    label: 'Pay Fees',
    to: '/student/fees',
    icon: Wallet,
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [clock, setClock] = useState(() => getKolkataClock());
  const [latestNotices, setLatestNotices] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [noticesError, setNoticesError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(getKolkataClock());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboard = useCallback(async (signal) => {
    setLoadingNotices(true);
    setNoticesError(false);
    try {
      const res = await api.get('/student/dashboard', { signal });
      if (signal?.aborted) return;
      const payload = res.data?.data || {};
      setLatestNotices(Array.isArray(payload.latestNotices) ? payload.latestNotices : []);
      setStats(payload.stats || null);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      if (!signal?.aborted) {
        setNoticesError(true);
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingNotices(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboard(controller.signal);
    return () => controller.abort();
  }, [fetchDashboard]);

  if (!user) return null;

  const firstName = (user.name || 'Student').trim().split(/\s+/)[0];
  const unreadCount = latestNotices.filter((n) => !n.isRead).length;
  const staggerContainer = getStaggerContainer(prefersReducedMotion, 0.05);
  const fadeUpItem = getFadeUpItem(prefersReducedMotion, 14);

  const statCards = [
    {
      label: 'Attendance',
      value: stats?.attendance ?? '—',
      subtitle: stats?.attendanceSubtitle || 'Tracking coming soon',
      icon: GraduationCap,
      tone: 'emerald',
    },
    {
      label: 'Pending Homework',
      value: stats?.pendingHomework ?? '—',
      subtitle: stats?.homeworkSubtitle || 'Assignments coming soon',
      icon: ClipboardList,
      tone: 'amber',
    },
    {
      label: 'Upcoming Test',
      value: stats?.upcomingTest ?? '—',
      subtitle: stats?.testSubtitle || 'Mock tests coming soon',
      icon: BookOpenCheck,
      tone: 'indigo',
    },
    {
      label: 'Fees Due',
      value: stats?.feesDue ?? '—',
      subtitle: stats?.feesSubtitle || 'Billing coming soon',
      icon: Wallet,
      tone: 'blue',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Gentle "Add your photo" banner for existing students without a photo */}
      {!user.photo?.url && !user.profilePhotoUrl && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/80 px-4 py-3 text-sm text-blue-900 sm:flex-row sm:items-center">
          <p className="font-medium">
            <strong>Complete your profile:</strong> Add your profile photo so your teacher can recognize you and include it on your ID Card.
          </p>
          <Link to="/student/profile" className="shrink-0">
            <Button size="sm" variant="outline">
              Add your photo
            </Button>
          </Link>
        </div>
      )}

      {/* Hero Welcome Card with Live IST Clock */}
      <motion.div {...getScrollRevealProps(prefersReducedMotion, 0)}>
        <GlassCard strong rounded="3xl" padding="p-5 sm:p-7" className="student-glass-hover">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex min-w-0 items-start gap-4 sm:items-center">
              <Link
                to="/student/profile"
                aria-label="Open my profile"
                className="student-avatar-glow shrink-0 rounded-full"
              >
                <Avatar name={user.name} src={user.profilePhotoUrl || undefined} size="lg" />
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="approved" icon={CheckCircle2}>
                    Approved
                  </Badge>
                  <Badge variant="primary">Class {user.class}</Badge>
                </div>
                <h1 className="mt-2 break-words font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
                  {clock.greeting}, {firstName}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Enrolled at Sahitya Bhavan under {teacherProfile.name}.
                </p>
              </div>
            </div>

            <div className="student-tile-hover inline-flex shrink-0 items-center gap-2.5 self-start rounded-2xl border border-blue-100/90 bg-blue-50/75 px-4 py-3 text-slate-700 md:self-center">
              <Clock className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Live Time (IST)
                </p>
                <p className="whitespace-nowrap text-xs font-semibold tabular-nums text-slate-800 sm:text-sm">
                  {clock.formatted}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Stat Cards */}
      <motion.section
        aria-label="Quick overview stats"
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        {statCards.map((card) => (
          <motion.div key={card.label} variants={fadeUpItem}>
            <StatCard
              label={card.label}
              value={card.value}
              subtitle={card.subtitle}
              icon={card.icon}
              tone={card.tone}
            />
          </motion.div>
        ))}
      </motion.section>

      {/* Quick Actions + Latest Notices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Actions */}
        <motion.section
          {...getScrollRevealProps(prefersReducedMotion, 0.05)}
          aria-labelledby="quick-actions-heading"
          className="lg:col-span-5"
        >
          <GlassCard
            strong
            rounded="3xl"
            padding="p-5 sm:p-6"
            className="student-glass-hover h-full"
          >
            <h2 id="quick-actions-heading" className="text-base font-bold text-slate-800 sm:text-lg">
              Quick Actions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">Jump straight to your study tools.</p>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="mt-4 grid grid-cols-2 gap-3"
            >
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <motion.div
                    key={action.label}
                    variants={fadeUpItem}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    transition={TAP_SPRING}
                  >
                    <Link
                      to={action.to}
                      className="student-tile-hover group flex min-h-[88px] flex-col justify-between rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-110 ${action.tone}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="mt-3 flex items-center justify-between text-sm font-bold text-slate-800 group-hover:text-blue-700">
                        <span className="truncate">{action.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          </GlassCard>
        </motion.section>

        {/* Latest Notices */}
        <motion.section
          {...getScrollRevealProps(prefersReducedMotion, 0.1)}
          aria-labelledby="latest-notices-heading"
          className="lg:col-span-7"
        >
          <GlassCard
            strong
            rounded="3xl"
            padding="p-5 sm:p-6"
            className="student-glass-hover flex h-full flex-col"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2
                      id="latest-notices-heading"
                      className="text-base font-bold text-slate-800 sm:text-lg"
                    >
                      Latest Notices
                    </h2>
                    {unreadCount > 0 && (
                      <Badge variant="primary" className="px-2 py-0.5 text-[11px]">
                        {unreadCount} new
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Announcements from Sahitya Bhavan.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {noticesError && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={RefreshCw}
                    onClick={() => fetchDashboard()}
                  >
                    Retry
                  </Button>
                )}
                <Link to="/student/notices">
                  <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="right">
                    View all
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-center">
              {loadingNotices ? (
                <div className="space-y-2.5" aria-busy="true">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="h-16 animate-pulse rounded-2xl border border-white/80 bg-white/60"
                    />
                  ))}
                </div>
              ) : latestNotices.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title={noticesError ? 'Could not load notices' : 'No notices yet'}
                  description={
                    noticesError
                      ? 'Check your connection and try refreshing. Important announcements will appear here.'
                      : 'Important announcements, exam dates, and holiday reminders from your teacher will appear here.'
                  }
                  className="w-full border-dashed border-blue-200/80 bg-blue-50/40 py-8 shadow-none"
                />
              ) : (
                <motion.div
                  variants={staggerContainer}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  className="space-y-2.5"
                >
                  {latestNotices.map((notice) => (
                    <motion.div key={notice._id} variants={fadeUpItem}>
                      <Link
                        to="/student/notices"
                        className="student-tile-hover group flex items-start gap-3 rounded-2xl border border-white/80 bg-white/70 p-3.5 shadow-sm"
                      >
                        <span className="mt-1.5 shrink-0">
                          {!notice.isRead ? (
                            <span
                              className="block h-2.5 w-2.5 rounded-full bg-blue-600"
                              aria-label="Unread notice"
                            />
                          ) : (
                            <span
                              className="block h-2.5 w-2.5 rounded-full bg-slate-200"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-slate-800 group-hover:text-blue-700">
                              {notice.title}
                            </p>
                            {notice.isImportant && (
                              <Badge
                                variant="rejected"
                                icon={Pin}
                                className="px-2 py-0.5 text-[10px]"
                              >
                                Important
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {notice.category} &middot; {formatDate(notice.createdAt)}
                          </p>
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-blue-600" />
                      </Link>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </div>
          </GlassCard>
        </motion.section>
      </div>

      {/* Your Mentor Card */}
      <motion.section
        {...getScrollRevealProps(prefersReducedMotion, 0.08)}
        aria-label="Your Mentor"
      >
        <MentorCard />
      </motion.section>
    </div>
  );
}