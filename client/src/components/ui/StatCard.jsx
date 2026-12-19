import GlassCard from './GlassCard';
import { cn } from '../../utils/cn';

const TONES = {
  blue: 'bg-blue-50 text-blue-600 ring-blue-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'blue',
  subtitle,
  active = false,
  onClick,
}) {
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn('w-full text-left', onClick && 'cursor-pointer')}
    >
      <GlassCard
        hover={Boolean(onClick)}
        padding="p-5"
        className={cn(
          'student-stat-card student-glass-hover flex items-center justify-between gap-4 transition-all',
          active && 'ring-2 ring-blue-500 bg-white/85'
        )}
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-800 sm:text-3xl">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={cn(
              'student-stat-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1',
              TONES[tone] || TONES.blue
            )}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </GlassCard>
    </Wrapper>
  );
}
