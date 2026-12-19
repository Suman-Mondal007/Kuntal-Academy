import {
  Bell,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  MessageSquareHeart,
  Trophy,
  User,
  Wallet,
} from 'lucide-react';

export const STUDENT_NAV_ITEMS = [
  { to: '/student', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My Profile', shortLabel: 'Profile', icon: User },
  { to: '/student/classes', label: 'Class Schedule', shortLabel: 'Classes', icon: CalendarDays },
  { to: '/student/doubts', label: 'Doubts', shortLabel: 'Doubts', icon: HelpCircle },
  { to: '/student/notes', label: 'Notes', shortLabel: 'Notes', icon: FileText },
  { to: '/student/syllabus', label: 'Syllabus', shortLabel: 'Syllabus', icon: BookMarked },
  { to: '/student/homework', label: 'Homework', shortLabel: 'Homework', icon: ClipboardList },
  { to: '/student/tests', label: 'Mock Tests', shortLabel: 'Tests', icon: BookOpenCheck },
  { to: '/student/results', label: 'Results', shortLabel: 'Results', icon: Trophy },
  { to: '/student/attendance', label: 'Attendance', shortLabel: 'Attendance', icon: GraduationCap },
  { to: '/student/fees', label: 'Fees & Payments', shortLabel: 'Fees', icon: Wallet },
  { to: '/student/notices', label: 'Notice Board', shortLabel: 'Notices', icon: Bell },
  { to: '/student/feedback', label: 'Feedback', shortLabel: 'Feedback', icon: MessageSquareHeart },
];

export const STUDENT_MOBILE_PRIMARY_PATHS = [
  '/student',
  '/student/doubts',
  '/student/notes',
  '/student/tests',
];
