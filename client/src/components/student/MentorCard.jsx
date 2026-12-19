import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  HelpCircle,
  Mail,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { Avatar, Badge, Button, GlassCard } from '../ui';
import { teacherProfile } from '../../config/teacherProfile';

function computeIsAvailableNow() {
  const schedule = teacherProfile.contact?.availabilitySchedule;
  if (!schedule || !Array.isArray(schedule.days)) return false;

  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).formatToParts(now);

  const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const weekday = parts.find((p) => p.type === 'weekday')?.value;
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);

  const dayIdx = dayMap[weekday];
  if (!schedule.days.includes(dayIdx)) return false;

  const currentMins = hour * 60 + minute;
  const startMins = (schedule.startHour ?? 17) * 60 + (schedule.startMinute ?? 0);
  const endMins = (schedule.endHour ?? 20) * 60 + (schedule.endMinute ?? 0);
  return currentMins >= startMins && currentMins < endMins;
}

export default function MentorCard({ className = '' }) {
  const [available, setAvailable] = useState(() => computeIsAvailableNow());

  useEffect(() => {
    const id = setInterval(() => {
      setAvailable(computeIsAvailableNow());
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const phone = (teacherProfile.contact?.phone || '').trim();
  const whatsappDigits = (teacherProfile.contact?.whatsapp || '').replace(/\D/g, '');
  const email = (teacherProfile.contact?.email || '').trim();
  const doubtHours = teacherProfile.contact?.doubtClearingHours || teacherProfile.contact?.timings;
  const officeHours = teacherProfile.contact?.officeHours || teacherProfile.contact?.timings;

  return (
    <GlassCard
      strong
      rounded="3xl"
      padding="p-5 sm:p-6"
      className={`student-glass-hover ${className}`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Mentor Info */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start min-w-0">
          <div className="student-avatar-glow shrink-0 self-start rounded-full">
            <Avatar
              name={teacherProfile.name}
              src={teacherProfile.photoUrl}
              size="xl"
              className="h-16 w-16 sm:h-20 sm:w-20"
            />
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                Your Mentor
              </span>
              <Badge variant={available ? 'approved' : 'neutral'} dot>
                {available ? 'Available now' : 'Offline'}
              </Badge>
            </div>

            <div>
              <h2 className="font-serif text-xl font-bold text-slate-800 sm:text-2xl">
                {teacherProfile.name}
              </h2>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                {teacherProfile.qualifications}
              </p>
            </div>

            {/* Subjects */}
            <div className="flex flex-wrap gap-1.5">
              {(teacherProfile.subjects || []).map((subject) => (
                <Badge key={subject} variant="sky">
                  {subject}
                </Badge>
              ))}
            </div>

            {/* Hours */}
            <div className="flex flex-col gap-1 pt-1 text-xs text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-5">
              {doubtHours && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-blue-500" aria-hidden="true" />
                  <span>
                    <strong className="text-slate-700">Doubt-clearing:</strong> {doubtHours}
                  </span>
                </span>
              )}
              {officeHours && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
                  <span>
                    <strong className="text-slate-700">Office hours:</strong> {officeHours}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap lg:w-[290px] lg:shrink-0 lg:justify-end">
          <Link to="/student/doubts" className="col-span-2 sm:col-span-1">
            <Button size="sm" icon={HelpCircle} fullWidth>
              Ask a Doubt
            </Button>
          </Link>

          {whatsappDigits && (
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex"
            >
              <Button
                variant="outline"
                size="sm"
                icon={MessageCircle}
                fullWidth
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
              >
                WhatsApp
              </Button>
            </a>
          )}

          {phone && (
            <a href={`tel:${phone.replace(/\s+/g, '')}`} className="inline-flex">
              <Button variant="secondary" size="sm" icon={Phone} fullWidth>
                Call
              </Button>
            </a>
          )}

          {email && (
            <a href={`mailto:${email}`} className="inline-flex">
              <Button variant="secondary" size="sm" icon={Mail} fullWidth>
                Email
              </Button>
            </a>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
