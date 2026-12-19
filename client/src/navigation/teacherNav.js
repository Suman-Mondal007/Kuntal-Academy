import {
  BarChart3,
  Bell,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Settings,
  Trophy,
  UserCheck,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';

export const TEACHER_NAV_ITEMS = [
  { to: '/teacher', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/teacher/admissions', label: 'Admissions', shortLabel: 'Admissions', icon: UserCheck, badgeKey: 'pending' },
  { to: '/teacher/students', label: 'Students', shortLabel: 'Students', icon: Users },
  { to: '/teacher/attendance', label: 'Attendance', shortLabel: 'Attendance', icon: ClipboardCheck },
  { to: '/teacher/doubts', label: 'Doubts', shortLabel: 'Doubts', icon: HelpCircle },
  { to: '/teacher/notes', label: 'Notes', shortLabel: 'Notes', icon: FileText },
  { to: '/teacher/syllabus', label: 'Syllabus', shortLabel: 'Syllabus', icon: BookMarked },
  { to: '/teacher/exams', label: 'Exams & Tests', shortLabel: 'Exams', icon: BookOpenCheck },
  { to: '/teacher/results', label: 'Results & Marks', shortLabel: 'Results', icon: Trophy },
  { to: '/teacher/homework', label: 'Homework', shortLabel: 'Homework', icon: ClipboardList },
  { to: '/teacher/schedule', label: 'Class Schedule', shortLabel: 'Schedule', icon: CalendarDays },
  { to: '/teacher/fees', label: 'Fees & Payments', shortLabel: 'Fees', icon: Wallet },
  { to: '/teacher/notices', label: 'Notice Board', shortLabel: 'Notices', icon: Bell },
  { to: '/teacher/requests', label: 'Change Requests', shortLabel: 'Requests', icon: UserCog },
  { to: '/teacher/reports', label: 'Reports', shortLabel: 'Reports', icon: BarChart3 },
  { to: '/teacher/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export const TEACHER_MOBILE_PRIMARY_PATHS = [
  '/teacher',
  '/teacher/students',
  '/teacher/attendance',
  '/teacher/doubts',
];
