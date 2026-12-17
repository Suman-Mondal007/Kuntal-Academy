import { Inbox } from 'lucide-react';
import GlassCard from './GlassCard';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'No records match your current view.',
  action,
  className,
}) {
  return (
    <GlassCard className={`flex flex-col items-center justify-center py-12 px-6 text-center ${className || ''}`}>
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500 ring-1 ring-blue-100">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-slate-800 sm:text-lg">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </GlassCard>
  );
}
