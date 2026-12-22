import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays, Plus, Save, Trash2 } from 'lucide-react';
import { Button, EmptyState, GlassCard, Input, Select, SkeletonCard } from '../../components/ui';
import ClassFilter from '../../components/common/ClassFilter';
import { teacherApi } from '../../services/teacherApi';
import { getErrorMessage } from '../../services/api';
import { DEFAULT_SUBJECT, MIN_CLASS } from '../../config/classes';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function TeacherSchedulePage() {
  const [selectedClass, setSelectedClass] = useState('10');
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchTimetable = useCallback(async () => {
    setLoading(true);
    try {
      const cls = selectedClass === 'all' ? String(MIN_CLASS) : selectedClass;
      const res = await teacherApi.getTimetable(cls);
      setSlots(res.data?.data?.slots || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load timetable.'));
    } finally {
      setLoading(false);
    }
  }, [selectedClass]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const addSlot = () => {
    setSlots((prev) => [
      ...prev,
      {
        day: 'Monday',
        startTime: '17:00',
        endTime: '18:00',
        subject: DEFAULT_SUBJECT,
        topic: '',
        roomOrMode: 'Offline Batch',
        joinLink: '',
      },
    ]);
  };

  const updateSlot = (idx, key, val) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, [key]: val } : s)));
  };

  const removeSlot = (idx) => {
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cls = Number(selectedClass === 'all' ? 1 : selectedClass);
      await teacherApi.saveTimetable({ class: cls, slots });
      toast.success(`Timetable saved for Class ${cls}!`);
      fetchTimetable();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save timetable.'));
    } finally {
      setSaving(false);
    }
  };

  const activeCls = selectedClass === 'all' ? '1' : selectedClass;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Class Schedule
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure weekly batch timings and optional online join links per class.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={Plus} onClick={addSlot}>
            Add Slot
          </Button>
          <Button icon={Save} loading={saving} onClick={handleSave}>
            Save Timetable
          </Button>
        </div>
      </div>

      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <ClassFilter
          value={activeCls}
          onChange={(v) => setSelectedClass(v === 'all' ? '1' : v)}
        />

        {loading ? (
          <SkeletonCard />
        ) : slots.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={`No slots for Class ${activeCls}`}
            description="Add weekly class timings for students to view in their schedule."
            action={<Button icon={Plus} onClick={addSlot}>Add First Slot</Button>}
          />
        ) : (
          <div className="space-y-3">
            {slots.map((slot, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2.5 rounded-2xl border border-white/80 bg-white/70 p-4 sm:grid-cols-2 lg:grid-cols-12 items-end"
              >
                <div className="lg:col-span-2">
                  <Select
                    label="Day"
                    value={slot.day}
                    onChange={(e) => updateSlot(idx, 'day', e.target.value)}
                    options={DAYS.map((d) => ({ value: d, label: d }))}
                  />
                </div>
                <div className="lg:col-span-1">
                  <Input label="Start" value={slot.startTime} onChange={(e) => updateSlot(idx, 'startTime', e.target.value)} />
                </div>
                <div className="lg:col-span-1">
                  <Input label="End" value={slot.endTime} onChange={(e) => updateSlot(idx, 'endTime', e.target.value)} />
                </div>
                <div className="lg:col-span-2">
                  <Input label="Subject" value={slot.subject} onChange={(e) => updateSlot(idx, 'subject', e.target.value)} />
                </div>
                <div className="lg:col-span-2">
                  <Input label="Mode / Room" value={slot.roomOrMode} onChange={(e) => updateSlot(idx, 'roomOrMode', e.target.value)} />
                </div>
                <div className="lg:col-span-3">
                  <Input
                    label="Online Link (optional)"
                    placeholder="https://meet.google.com/..."
                    value={slot.joinLink || ''}
                    onChange={(e) => updateSlot(idx, 'joinLink', e.target.value)}
                  />
                </div>
                <div className="lg:col-span-1 flex justify-end">
                  <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600" onClick={() => removeSlot(idx)} />
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
