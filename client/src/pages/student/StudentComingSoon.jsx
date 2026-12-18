import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  HelpCircle,
  Sparkles,
  Trophy,
  Wallet,
} from 'lucide-react';
import { Badge, Button, EmptyState } from '../../components/ui';

const ICONS = {
  classes: CalendarDays,
  doubts: HelpCircle,
  notes: FileText,
  homework: ClipboardList,
  tests: BookOpenCheck,
  results: Trophy,
  attendance: GraduationCap,
  fees: Wallet,
  notices: Bell,
};

export default function StudentComingSoon({ moduleKey = 'notes', title, description }) {
  const Icon = ICONS[moduleKey] || Sparkles;

  return (
    <div className="py-4 sm:py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Badge variant="sky" icon={Sparkles}>
          Coming soon
        </Badge>
      </div>
      <EmptyState
        icon={Icon}
        title={title}
        description={description}
        className="py-16"
        action={
          <Link to="/student">
            <Button variant="secondary" icon={ArrowLeft}>
              Back to Dashboard
            </Button>
          </Link>
        }
      />
    </div>
  );
}
