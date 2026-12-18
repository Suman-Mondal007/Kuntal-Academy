import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Pin,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { Avatar, Badge, Button, EmptyState, GlassCard, StatCard } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { teacherProfile } from '../../config/teacherProfile';
import { api } from '../../services/api';

function getKolkataClock() {
  const now = new Date();
  const hourStr = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(now);
  const hour = Number(hourStr);

  let greeting = 'Good evening';
  if (hour >= 4 && hour < 12) greeting = 'Good morning';
  else if (hour >= 12 && hour < 17) greeting = 'Good afternoon';

  const datePart = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(now);

  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(now);

  return {
    greeting,
    formatted: `${datePart} · ${timePart}`,
  };
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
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
  const [clock, setClock] = useState(() => getKolkataClock());
  const [latestNotices, setLatestNotices] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(getKolkataClock());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/student/dashboard')
      .then((res) => {
        if (active) setLatestNotices(res.data?.data?.latestNotices || []);
      })
      .catch(() => {
        // Keep clean empty state if API unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  const firstName = (user.name || 'Student').trim().split(/\s+/)[0];

  const profileRows = [
    { label: 'Full Name', value: user.name, icon: User },
    { label: 'Class', value: `Class ${user.class}`, icon: GraduationCap },
    { label: 'Date of Birth', value: formatDate(user.dob), icon: Calendar },
    { label: 'Gender', value: user.gender, icon: User },
    { label: 'School Name', value: user.schoolName, icon: Building2 },
    { label: "Father's Name", value: user.fatherName, icon: Users },
    { label: "Mother's Name", value: user.motherName || 'Not provided', icon: Users },
    { label: 'Mobile Number', value: user.mobile, icon: Phone },
    { label: 'Alternate Mobile', value: user.altMobile || 'Not provided', icon: Phone },
    { label: 'Email Address', value: user.email, icon: Mail },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Welcome Card with Live IST Clock */}
      <GlassCard strong rounded="3xl" padding="p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <Avatar name={user.name} src={user.profilePhotoUrl || undefined} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="approved" icon={CheckCircle2}>
                  Approved
                </Badge>
                <Badge variant="primary">Class {user.class}</Badge>
              </div>
              <h1 className="mt-2 font-serif text-2xl font-bold text-slate-800 sm:text-3xl truncate">
                {clock.greeting}, {firstName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Enrolled at Sahitya Bhavan under {teacherProfile.name}.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2.5 self-start md:self-center rounded-2xl border border-blue-100/90 bg-blue-50/75 px-4 py-3 text-slate-700">
            <Clock className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                Live Time (IST)
              </p>
              <p className="text-xs sm:text-sm font-semibold tabular-nums text-slate-800">
                {clock.formatted}
              </p>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Stat Cards */}
      <section
        aria-label="Quick overview stats"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <StatCard
          label="Attendance"
          value="—"
          subtitle="Tracking coming soon"
          icon={GraduationCap}
          tone="emerald"
        />
        <StatCard
          label="Pending Homework"
          value="—"
          subtitle="Assignments coming soon"
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          label="Upcoming Test"
          value="—"
          subtitle="Mock tests coming soon"
          icon={BookOpenCheck}
          tone="indigo"
        />
        <StatCard
          label="Fees Due"
          value="—"
          subtitle="Billing coming soon"
          icon={Wallet}
          tone="blue"
        />
      </section>

      {/* Quick Actions + Latest Notices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Actions */}
        <section aria-labelledby="quick-actions-heading" className="lg:col-span-5">
          <GlassCard strong rounded="3xl" padding="p-5 sm:p-6" className="h-full">
            <h2 id="quick-actions-heading" className="text-base font-bold text-slate-800 sm:text-lg">
              Quick Actions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">Jump straight to your study tools.</p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    to={action.to}
                    className="group flex min-h-[88px] flex-col justify-between rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm transition-all hover:border-blue-300 hover:bg-white hover:shadow-glass focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${action.tone}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="mt-3 flex items-center justify-between text-sm font-bold text-slate-800 group-hover:text-blue-700">
                      <span className="truncate">{action.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </GlassCard>
        </section>

        {/* Latest Notices */}
        <section aria-labelledby="latest-notices-heading" className="lg:col-span-7">
          <GlassCard strong rounded="3xl" padding="p-5 sm:p-6" className="h-full flex flex-col">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2
                  id="latest-notices-heading"
                  className="text-base font-bold text-slate-800 sm:text-lg"
                >
                  Latest Notices
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Announcements from Sahitya Bhavan.
                </p>
              </div>
              <Link to="/student/notices">
                <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="right">
                  View all
                </Button>
              </Link>
            </div>

            <div className="flex-1 flex flex-col justify-center">
              {latestNotices.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="No notices yet"
                  description="Important announcements, exam dates, and holiday reminders from your teacher will appear here."
                  className="w-full py-8 shadow-none border-dashed border-blue-200/80 bg-blue-50/40"
                />
              ) : (
                <div className="space-y-2.5">
                  {latestNotices.map((notice) => (
                    <Link
                      key={notice._id}
                      to="/student/notices"
                      className="flex items-start gap-3 rounded-2xl border border-white/80 bg-white/70 p-3.5 shadow-sm transition-all hover:border-blue-300 hover:bg-white"
                    >
                      <span className="mt-1.5 shrink-0">
                        {!notice.isRead ? (
                          <span
                            className="block h-2.5 w-2.5 rounded-full bg-blue-600"
                            aria-label="Unread notice"
                          />
                        ) : (
                          <span className="block h-2.5 w-2.5 rounded-full bg-slate-200" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {notice.title}
                          </p>
                          {notice.isImportant && (
                            <Badge variant="rejected" icon={Pin} className="px-2 py-0.5 text-[10px]">
                              Important
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {notice.category} &middot; {formatDate(notice.createdAt)}
                        </p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </GlassCard>
        </section>
      </div>

      {/* My Profile (Preserved Read-Only Profile Card) */}
      <section aria-labelledby="my-profile-heading">
        <GlassCard strong rounded="3xl" padding="p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="my-profile-heading" className="text-lg font-bold text-slate-800 sm:text-xl">
                My Profile
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Your verified admission details (approved on{' '}
                {formatDate(user.approvedAt || user.updatedAt)}).
              </p>
            </div>
            <Badge variant="neutral">Read Only</Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profileRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="rounded-2xl border border-white/75 bg-white/65 p-3.5 shadow-sm"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {row.label}
                  </p>
                  <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-slate-800 break-words">
                    <Icon className="h-4 w-4 shrink-0 text-blue-500" aria-hidden="true" />
                    <span className="min-w-0 break-all">{row.value}</span>
                  </p>
                </div>
              );
            })}

            <div className="rounded-2xl border border-white/75 bg-white/65 p-3.5 shadow-sm sm:col-span-2 lg:col-span-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Residential Address
              </p>
              <p className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-slate-800">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" aria-hidden="true" />
                <span>{user.address}</span>
              </p>
            </div>
          </div>
        </GlassCard>
      </section>
    </div>
  );
}
