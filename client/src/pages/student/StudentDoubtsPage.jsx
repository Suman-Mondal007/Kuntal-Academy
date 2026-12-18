import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  History,
  ImagePlus,
  Search,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
  Youtube,
} from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  Select,
  SkeletonCard,
  SuccessTick,
  Textarea,
} from '../../components/ui';
import AudioRecorder from '../../components/student/AudioRecorder';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage, resolveAssetUrl } from '../../services/api';

const TABS = [
  { id: 'live', label: 'Live Doubt Solve', short: 'Live Solve', icon: Youtube },
  { id: 'teacher', label: 'Send to Teacher', short: 'Ask Teacher', icon: Send },
  { id: 'history', label: 'History', short: 'History', icon: History },
];

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Science',
  'English & Literature',
  'Social Studies',
  'Hindi / Bengali',
  'Computer',
  'Other',
];

const TOPIC_SUGGESTIONS = [
  { label: 'Quadratic Equations', subject: 'Mathematics' },
  { label: 'Light Reflection & Refraction', subject: 'Science' },
  { label: 'Active and Passive Voice', subject: 'English & Literature' },
  { label: 'Linear Equations in One Variable', subject: 'Mathematics' },
  { label: 'Photosynthesis Process', subject: 'Science' },
  { label: 'Tenses Explained Easily', subject: 'English & Literature' },
  { label: 'Fractions and Decimals', subject: 'Mathematics' },
  { label: 'French Revolution Summary', subject: 'Social Studies' },
];

const doubtSchema = z.object({
  subject: z.string().min(2, 'Please select a subject.'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(160),
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your doubt in at least 10 characters.')
    .max(3000),
});

function formatDate(val) {
  if (!val) return '';
  return new Date(val).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusBadgeVariant(status) {
  if (status === 'solved') return 'approved';
  if (status === 'reopened') return 'indigo';
  return 'pending';
}

export default function StudentDoubtsPage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState('live');

  // Tab A: Live YouTube Search
  const [topic, setTopic] = useState('');
  const [includeClass, setIncludeClass] = useState(true);
  const [recentSearches, setRecentSearches] = useState([]);

  // Tab B: Send to Teacher
  const [images, setImages] = useState([]); // [{ file, previewUrl }]
  const [audioFile, setAudioFile] = useState(null);
  const [recorderKey, setRecorderKey] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');

  // Tab C: History
  const [historyFilter, setHistoryFilter] = useState('all');
  const [historySearch, setHistorySearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [doubts, setDoubts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Detail modal
  const [selectedDoubt, setSelectedDoubt] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [followupText, setFollowupText] = useState('');
  const [sendingFollowup, setSendingFollowup] = useState(false);
  const [feedbackBusy, setFeedbackBusy] = useState(false);

  const form = useForm({
    resolver: zodResolver(doubtSchema),
    defaultValues: { subject: 'Mathematics', title: '', description: '' },
  });

  const watchedDescription = form.watch('description') || '';

  // Load search history
  useEffect(() => {
    api
      .get('/student/search-history')
      .then((res) => setRecentSearches(res.data?.data?.queries || []))
      .catch(() => {});
  }, []);

  // Cleanup image preview object URLs
  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounce history search
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(historySearch.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(id);
  }, [historySearch]);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/student/doubts', {
        params: {
          status: historyFilter,
          search: debouncedSearch,
          page,
          limit: 8,
        },
      });
      setDoubts(res.data?.data?.doubts || []);
      setPagination(res.data?.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load doubt history.'));
    } finally {
      setLoadingHistory(false);
    }
  }, [historyFilter, debouncedSearch, page]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  // Tab A Handlers
  const triggerYoutubeSearch = async (rawTopic, subject = 'General') => {
    const clean = rawTopic.trim();
    if (!clean) {
      toast.error('Please enter a topic to search.');
      return;
    }

    const queryText =
      includeClass && user?.class
        ? `${clean} class ${user.class} explanation`
        : `${clean} explanation`;
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(queryText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');

    try {
      const res = await api.post('/student/search-history', {
        topic: clean,
        subject,
        includeClass,
      });
      setRecentSearches(res.data?.data?.queries || []);
    } catch {
      // Non-blocking history save
    }
  };

  // Tab B Handlers
  const handlePickImages = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = 3 - images.length;
    if (remaining <= 0) {
      toast.error('You can attach up to 3 images per doubt.');
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const accepted = [];
    for (const file of files.slice(0, remaining)) {
      if (!allowed.includes(file.type)) {
        toast.error(`${file.name}: Only JPG, PNG, or WEBP images are allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: Max image size is 5MB.`);
        continue;
      }
      accepted.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    setImages((prev) => [...prev, ...accepted]);
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmitDoubt = async (values) => {
    setSubmitting(true);
    setUploadProgress(0);
    try {
      const fd = new FormData();
      fd.append('subject', values.subject);
      fd.append('title', values.title);
      fd.append('description', values.description);
      images.forEach((img) => fd.append('images', img.file));
      if (audioFile) fd.append('audio', audioFile);

      await api.post('/student/doubts', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });

      toast.success('Doubt sent to your teacher!');
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setImages([]);
      setAudioFile(null);
      setRecorderKey((k) => k + 1);
      form.reset({ subject: values.subject, title: '', description: '' });
      setSuccessOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to submit doubt.'));
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  // Tab C Handlers
  const handleOpenDoubt = async (doubtSummary) => {
    setSelectedDoubt(doubtSummary);
    setLoadingDetail(true);
    setFollowupText('');
    try {
      const res = await api.get(`/student/doubts/${doubtSummary._id}`);
      const fullDoubt = res.data?.data?.doubt;
      if (fullDoubt) {
        setSelectedDoubt(fullDoubt);
        setDoubts((prev) =>
          prev.map((d) => (d._id === fullDoubt._id ? { ...d, studentSeen: true } : d))
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load doubt details.'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSendFollowup = async (e) => {
    e.preventDefault();
    if (!selectedDoubt || followupText.trim().length < 2) {
      toast.error('Please write a follow-up message.');
      return;
    }
    setSendingFollowup(true);
    try {
      const res = await api.post(`/student/doubts/${selectedDoubt._id}/followup`, {
        text: followupText.trim(),
      });
      setSelectedDoubt(res.data?.data?.doubt || selectedDoubt);
      setFollowupText('');
      toast.success('Follow-up sent to teacher.');
      fetchHistory();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not send follow-up.'));
    } finally {
      setSendingFollowup(false);
    }
  };

  const handleFeedback = async (feedback) => {
    if (!selectedDoubt) return;
    setFeedbackBusy(true);
    try {
      const res = await api.patch(`/student/doubts/${selectedDoubt._id}/feedback`, {
        feedback,
        followupText: feedback === 'confused' ? followupText.trim() : '',
      });
      setSelectedDoubt(res.data?.data?.doubt || selectedDoubt);
      setFollowupText('');
      toast.success(
        feedback === 'understood'
          ? 'Awesome! Marked as understood.'
          : 'Reopened for teacher clarification.'
      );
      fetchHistory();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not submit feedback.'));
    } finally {
      setFeedbackBusy(false);
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
          Doubt Solver
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Get instant video explanations or send questions with photos &amp; voice notes to your
          teacher.
        </p>
      </div>

      {/* 3 Glass Option Tabs */}
      <div
        role="tablist"
        aria-label="Doubt solver modes"
        className="grid grid-cols-3 gap-2 sm:gap-3"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[60px] flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 rounded-2xl border px-2 py-2.5 sm:px-4 text-xs sm:text-sm font-bold transition-all ${
                active
                  ? 'border-blue-400 bg-white/90 text-blue-700 shadow-glass'
                  : 'border-white/70 bg-white/55 text-slate-600 hover:bg-white/80 hover:text-slate-900'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                <span className="sm:hidden">{tab.short}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* TAB A: LIVE DOUBT SOLVE */}
        {activeTab === 'live' && (
          <motion.div
            key="tab-live"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            <GlassCard strong rounded="3xl" padding="p-5 sm:p-8" className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                  <Youtube className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
                    Live Doubt Solve
                  </h2>
                  <p className="text-xs text-slate-500 sm:text-sm">
                    Search any concept and jump straight to YouTube video explanations.
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  triggerYoutubeSearch(topic);
                }}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={`Search any topic, e.g., Quadratic equations Class ${user?.class || 10}`}
                    className="min-h-[54px] w-full rounded-2xl border border-blue-200/90 bg-white/90 pl-12 pr-4 text-sm sm:text-base text-slate-800 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                  />
                </div>
                <Button type="submit" size="lg" icon={ExternalLink} iconPosition="right" className="min-h-[54px] shrink-0">
                  Search YouTube
                </Button>
              </form>

              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={includeClass}
                  onChange={(e) => setIncludeClass(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Add my class (<strong className="text-blue-700">Class {user?.class}</strong>) to
                search
              </label>

              {/* Popular Suggestion Chips */}
              <div className="space-y-2.5 pt-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
                  Popular Topic Suggestions
                </p>
                <div className="flex flex-wrap gap-2">
                  {TOPIC_SUGGESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setTopic(item.label);
                        triggerYoutubeSearch(item.label, item.subject);
                      }}
                      className="min-h-[38px] rounded-full border border-blue-100 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </GlassCard>

            {/* Recent Searches */}
            <GlassCard strong rounded="3xl" padding="p-5 sm:p-6">
              <h3 className="text-base font-bold text-slate-800 mb-3">Recent Searches</h3>
              {recentSearches.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Your recent YouTube topic searches will be saved here (last 20).
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((q, idx) => (
                    <button
                      key={`${q.topic}-${idx}`}
                      type="button"
                      onClick={() => {
                        setTopic(q.topic);
                        triggerYoutubeSearch(q.topic, q.subject);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/80 bg-blue-50/70 px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                    >
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{q.topic}</span>
                    </button>
                  ))}
                </div>
              )}
            </GlassCard>
          </motion.div>
        )}

        {/* TAB B: SEND TO TEACHER */}
        {activeTab === 'teacher' && (
          <motion.div
            key="tab-teacher"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <GlassCard strong rounded="3xl" padding="p-5 sm:p-8">
              <form onSubmit={form.handleSubmit(handleSubmitDoubt)} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Subject"
                    required
                    options={SUBJECT_OPTIONS.map((s) => ({ value: s, label: s }))}
                    error={form.formState.errors.subject?.message}
                    {...form.register('subject')}
                  />
                  <Input
                    label="Topic / Title"
                    required
                    placeholder="e.g., Factoring quadratic equations"
                    error={form.formState.errors.title?.message}
                    {...form.register('title')}
                  />
                </div>

                <div>
                  <Textarea
                    label="Detailed Description"
                    required
                    rows={4}
                    maxLength={3000}
                    placeholder="Describe where you got stuck so your teacher can explain it clearly..."
                    error={form.formState.errors.description?.message}
                    {...form.register('description')}
                  />
                  <p className="mt-1 text-right text-xs text-slate-400">
                    {watchedDescription.length} / 3000 (min 10 chars)
                  </p>
                </div>

                {/* Image Attachments (up to 3, mobile camera capture) */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700">
                      Attach Photos <span className="text-xs text-slate-400">(max 3 · JPG/PNG/WEBP · 5MB each)</span>
                    </span>
                    <span className="text-xs font-semibold text-blue-600">{images.length} / 3</span>
                  </div>

                  {images.length < 3 && (
                    <div className="flex flex-wrap gap-2.5">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-4 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50">
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        <span>Choose Images</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={handlePickImages}
                          className="sr-only"
                        />
                      </label>
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-4 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 sm:hidden">
                        <Camera className="h-4 w-4" aria-hidden="true" />
                        <span>Take Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handlePickImages}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  )}

                  {images.length > 0 && (
                    <div className="grid grid-cols-3 gap-3 max-w-md">
                      {images.map((img, idx) => (
                        <div key={img.previewUrl} className="relative group aspect-square overflow-hidden rounded-2xl border border-white bg-white shadow-sm">
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(img.previewUrl)}
                            className="h-full w-full"
                            aria-label="Preview attached image"
                          >
                            <img
                              src={img.previewUrl}
                              alt={`Attachment ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            aria-label="Remove image"
                            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Custom Audio Recorder */}
                <AudioRecorder key={recorderKey} onAudioChange={setAudioFile} disabled={submitting} />

                {/* Upload Progress Bar */}
                {submitting && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold text-blue-700">
                      <span>Uploading doubt...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <Button type="submit" size="lg" icon={Send} loading={submitting} className="w-full sm:w-auto">
                    Send Doubt to Teacher
                  </Button>
                </div>
              </form>
            </GlassCard>
          </motion.div>
        )}

        {/* TAB C: HISTORY */}
        {activeTab === 'history' && (
          <motion.div
            key="tab-history"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-1.5 rounded-2xl border border-blue-100 bg-white/65 p-1.5">
                {['all', 'pending', 'solved'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setHistoryFilter(status);
                      setPage(1);
                    }}
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold capitalize transition-all ${
                      historyFilter === status
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-blue-50'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <div className="w-full sm:w-64">
                <Input
                  icon={Search}
                  placeholder="Search doubts..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
              </div>
            </div>

            {loadingHistory ? (
              <div className="space-y-3">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : doubts.length === 0 ? (
              <EmptyState
                icon={HelpCircle}
                title="No doubts found"
                description="Ask your teacher a question from the Send to Teacher tab."
                action={
                  <Button icon={Send} onClick={() => setActiveTab('teacher')}>
                    Ask a Doubt
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {doubts.map((doubt) => (
                  <button
                    key={doubt._id}
                    type="button"
                    onClick={() => handleOpenDoubt(doubt)}
                    className="w-full text-left rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <GlassCard strong hover className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {!doubt.studentSeen && (
                            <span
                              className="h-2.5 w-2.5 rounded-full bg-blue-600 shrink-0"
                              title="Unread reply"
                              aria-label="Unread reply"
                            />
                          )}
                          <Badge variant="sky">{doubt.subject}</Badge>
                          <Badge variant={statusBadgeVariant(doubt.status)} dot className="capitalize">
                            {doubt.status}
                          </Badge>
                        </div>
                        <h3 className="text-base font-bold text-slate-800 truncate">{doubt.title}</h3>
                        <p className="text-xs text-slate-500">
                          {formatDate(doubt.createdAt)} &middot; {doubt.messages?.length || 1} message
                          {(doubt.messages?.length || 1) === 1 ? '' : 's'}
                        </p>
                      </div>
                      <ChevronRight className="hidden sm:block h-5 w-5 text-slate-400 shrink-0" />
                    </GlassCard>
                  </button>
                ))}
              </div>
            )}

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-500">
                  Page {pagination.page} of {pagination.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ChevronLeft}
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ChevronRight}
                    iconPosition="right"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Doubt Detail / Thread Modal */}
      <Modal
        isOpen={Boolean(selectedDoubt)}
        onClose={() => setSelectedDoubt(null)}
        title={selectedDoubt?.title || 'Doubt Thread'}
        subtitle={
          selectedDoubt
            ? `${selectedDoubt.subject} · ${formatDate(selectedDoubt.createdAt)}`
            : ''
        }
        size="lg"
      >
        {selectedDoubt && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusBadgeVariant(selectedDoubt.status)} dot className="capitalize">
                {selectedDoubt.status}
              </Badge>
              {selectedDoubt.feedback === 'understood' && (
                <Badge variant="approved" icon={CheckCircle2}>
                  Understood
                </Badge>
              )}
            </div>

            {/* Chat-style Message Thread */}
            <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-2xl border border-blue-100/80 bg-blue-50/40 p-3.5 sm:p-4">
              {loadingDetail ? (
                <p className="text-xs text-slate-500">Loading thread...</p>
              ) : (
                (selectedDoubt.messages?.length > 0
                  ? selectedDoubt.messages
                  : [
                      {
                        sender: 'student',
                        text: selectedDoubt.description,
                        images: selectedDoubt.images || [],
                        audioUrl: selectedDoubt.audioUrl || '',
                        createdAt: selectedDoubt.createdAt,
                      },
                    ]
                ).map((msg, idx) => {
                  const isTeacher = msg.sender === 'teacher';
                  return (
                    <div
                      key={msg._id || idx}
                      className={`flex flex-col ${isTeacher ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[82%] space-y-2 rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          isTeacher
                            ? 'bg-white border border-blue-100 text-slate-800'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        <p
                          className={`text-[11px] font-bold uppercase tracking-wider ${
                            isTeacher ? 'text-blue-600' : 'text-blue-100'
                          }`}
                        >
                          {isTeacher ? 'Teacher Reply' : 'You'}
                        </p>
                        {msg.text && <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>}

                        {msg.images?.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {msg.images.map((url) => (
                              <button
                                key={url}
                                type="button"
                                onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                                className="overflow-hidden rounded-xl border border-white/40 bg-white"
                              >
                                <img
                                  src={resolveAssetUrl(url)}
                                  alt="Doubt attachment"
                                  loading="lazy"
                                  className="h-28 w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}

                        {msg.audioUrl && (
                          <audio
                            controls
                            src={resolveAssetUrl(msg.audioUrl)}
                            className="w-full h-9 mt-1"
                            aria-label="Audio message"
                          />
                        )}

                        {msg.link && (
                          <a
                            href={msg.link}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold underline ${
                              isTeacher ? 'text-blue-600' : 'text-white'
                            }`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Reference Link
                          </a>
                        )}

                        <p
                          className={`text-[10px] ${
                            isTeacher ? 'text-slate-400' : 'text-blue-100/80'
                          }`}
                        >
                          {formatDate(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Feedback Buttons (when solved) */}
            {selectedDoubt.status === 'solved' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
                <p className="text-xs font-semibold text-emerald-900">
                  Did this answer clear your doubt?
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="success"
                    icon={ThumbsUp}
                    loading={feedbackBusy}
                    onClick={() => handleFeedback('understood')}
                  >
                    Understood
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={ThumbsDown}
                    loading={feedbackBusy}
                    onClick={() => handleFeedback('confused')}
                  >
                    Still confused
                  </Button>
                </div>
              </div>
            )}

            {/* Follow-up Input */}
            <form onSubmit={handleSendFollowup} className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Ask a follow-up question..."
                value={followupText}
                onChange={(e) => setFollowupText(e.target.value)}
              />
              <Button type="submit" icon={Send} loading={sendingFollowup} className="shrink-0">
                Reply
              </Button>
            </form>
          </div>
        )}
      </Modal>

      {/* Success Animation Modal */}
      <Modal
        isOpen={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          setActiveTab('history');
        }}
        showClose={false}
        size="sm"
      >
        <div className="py-3 text-center space-y-4">
          <SuccessTick />
          <div>
            <h2 className="font-serif text-2xl font-bold text-slate-800">Doubt Sent!</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Your teacher has received your question and will reply shortly. Check History anytime
              for updates.
            </p>
          </div>
          <Button
            fullWidth
            onClick={() => {
              setSuccessOpen(false);
              setActiveTab('history');
            }}
          >
            View Doubt History
          </Button>
        </div>
      </Modal>

      {/* Image Lightbox */}
      <Modal
        isOpen={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl('')}
        title="Image Preview"
        size="lg"
      >
        {lightboxUrl && (
          <img
            src={lightboxUrl}
            alt="Full preview"
            className="max-h-[70vh] w-full rounded-2xl object-contain bg-slate-50"
          />
        )}
      </Modal>
    </motion.div>
  );
}
