import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Sparkles,
  Trophy,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { Badge, Button, EmptyState } from '../../components/ui';

const ICONS = {
  students: Users,
  attendance: ClipboardCheck,
  notes: FileText,
  syllabus: BookMarked,
  exams: BookOpenCheck,
  results: Trophy,
  homework: ClipboardList,
  schedule: CalendarDays,
  fees: Wallet,
  requests: UserCog,
  reports: BarChart3,
};

export default function TeacherComingSoon({ moduleKey = 'students', title, description }) {
  const Icon = ICONS[moduleKey] || Sparkles;

  return (
    <div className="py-4 sm:py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Badge variant="sky" icon={Sparkles}>
          Coming in next phase
        </Badge>
      </div>
      <EmptyState
        icon={Icon}
        title={title}
        description={description}
        className="py-16"
        action={
          <Link to="/teacher">
            <Button variant="secondary" icon={ArrowLeft}>
              Back to Dashboard
            </Button>
          </Link>
        }
      />
    </div>
  );
}
