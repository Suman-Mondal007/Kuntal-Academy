import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays, ExternalLink } from 'lucide-react';
import { Badge, EmptyState, GlassCard, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage } from '../../services/api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function StudentClassesPage() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const todayName = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  useEffect(() => {
    studentApi
      .getTimetable()
      .then((res) => setSlots(res.data?.data?.slots || []))
      .catch((error) => toast.error(getErrorMessage(error, 'Could not load class schedule.')))
      .finally(() => setLoading(false));
  }, []);

  const grouped = DAYS.map((day) => ({
    day,
    items: slots
      .filter((s) => s.day === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
          Class Schedule
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Your weekly timetable and online class links.
        </p>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : grouped.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No timetable published yet"
          description="Your teacher will add weekly batch timings here soon."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {grouped.map(({ day, items }) => {
            const isToday = day === todayName;
            return (
              <GlassCard
                key={day}
                strong
                className={`space-y-3 ${isToday ? 'ring-2 ring-blue-500' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-800">{day}</h2>
                  {isToday && <Badge variant="primary">Today</Badge>}
                </div>

                <div className="space-y-2.5">
                  {items.map((slot, idx) => (
                    <div
                      key={slot._id || idx}
                      className="rounded-2xl border border-white/80 bg-white/70 p-3 text-sm space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-slate-800">{slot.subject}</p>
                        <span className="text-xs font-semibold text-blue-600">
                          {slot.startTime} – {slot.endTime}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{slot.roomOrMode}</p>
                      {slot.joinLink && (
                        <a
                          href={slot.joinLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-blue-600 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Join Online Class
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
