import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  ImagePlus,
  Link2,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  Select,
  SkeletonCard,
  Textarea,
} from '../ui';
import AudioRecorder from '../student/AudioRecorder';
import { api, getErrorMessage, resolveAssetUrl } from '../../services/api';

const STATUS_TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'solved', label: 'Solved' },
  { id: 'all', label: 'All' },
];

const CLASS_OPTIONS = [
  { value: 'all', label: 'All Classes' },
  ...Array.from({ length: 10 }, (_, i) => ({
    value: String(i + 1),
    label: `Class ${i + 1}`,
  })),
];

const SUBJECT_OPTIONS = [
  'all',
  'Mathematics',
  'Science',
  'English & Literature',
  'Social Studies',
  'Hindi / Bengali',
  'Computer',
  'Other',
];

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

function statusVariant(status) {
  if (status === 'solved') return 'approved';
  if (status === 'reopened') return 'indigo';
  return 'pending';
}

export default function TeacherDoubtsPanel() {
  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // Filters
  const [status, setStatus] = useState('pending');
  const [classFilter, setClassFilter] = useState('all');
  const [subject, setSubject] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  // Detail & Reply modal
  const [selectedDoubt, setSelectedDoubt] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyLink, setReplyLink] = useState('');
  const [replyImages, setReplyImages] = useState([]); // [{ file, previewUrl }]
  const [replyAudio, setReplyAudio] = useState(null);
  const [recorderKey, setRecorderKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');

  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    return () => {
      replyImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDoubts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/teacher/doubts', {
        params: {
          status,
          class: classFilter,
          subject,
          search: debouncedSearch,
          page,
          limit: 12,
        },
      });
      const data = res.data?.data;
      setDoubts(data?.doubts || []);
      setUnreadCount(data?.unreadCount || 0);
      setPagination(data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load doubts inbox.'));
    } finally {
      setLoading(false);
    }
  }, [status, classFilter, subject, debouncedSearch, page]);

  useEffect(() => {
    fetchDoubts();
  }, [fetchDoubts]);

  const resetReplyDraft = () => {
    replyImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setReplyImages([]);
    setReplyAudio(null);
    setReplyText('');
    setReplyLink('');
    setRecorderKey((k) => k + 1);
  };

  const openDoubt = async (doubtSummary) => {
    setSelectedDoubt(doubtSummary);
    setLoadingDetail(true);
    resetReplyDraft();
    try {
      const res = await api.get(`/teacher/doubts/${doubtSummary._id}`);
      const full = res.data?.data?.doubt;
      if (full) {
        setSelectedDoubt(full);
        setDoubts((prev) =>
          prev.map((d) => (d._id === full._id ? { ...d, teacherSeen: true } : d))
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load doubt details.'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const handlePickReplyImages = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const remaining = 3 - replyImages.length;
    if (remaining <= 0) {
      toast.error('Maximum 3 images per reply.');
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const accepted = [];
    for (const file of files.slice(0, remaining)) {
      if (!allowed.includes(file.type)) {
        toast.error(`${file.name}: Only JPG, PNG, or WEBP allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: Max size is 5MB.`);
        continue;
      }
      accepted.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    setReplyImages((prev) => [...prev, ...accepted]);
  };

  const handleRemoveReplyImage = (idx) => {
    setReplyImages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSendReply = async (markSolved) => {
    if (!selectedDoubt) return;
    if (!replyText.trim() && replyImages.length === 0 && !replyAudio && !replyLink.trim()) {
      toast.error('Write a reply, attach an image/audio, or add a reference link.');
      return;
    }
    if (replyLink.trim() && !/^https?:\/\//i.test(replyLink.trim())) {
      toast.error('Reference link must start with http:// or https://');
      return;
    }

    setSending(true);
    try {
      const fd = new FormData();
      fd.append('text', replyText.trim());
      fd.append('link', replyLink.trim());
      fd.append('markSolved', String(markSolved));
      replyImages.forEach((img) => fd.append('images', img.file));
      if (replyAudio) fd.append('audio', replyAudio);

      const res = await api.post(`/teacher/doubts/${selectedDoubt._id}/reply`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data?.message || 'Reply sent!');
      setSelectedDoubt(res.data?.data?.doubt || selectedDoubt);
      resetReplyDraft();
      await fetchDoubts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send reply.'));
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async (nextStatus) => {
    if (!selectedDoubt) return;
    try {
      const res = await api.patch(`/teacher/doubts/${selectedDoubt._id}/status`, {
        status: nextStatus,
      });
      setSelectedDoubt((prev) => (prev ? { ...prev, status: res.data?.data?.doubt?.status || nextStatus } : prev));
      toast.success(`Marked as ${nextStatus}.`);
      await fetchDoubts();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update status.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Doubts Inbox
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review student questions and reply with text, photos, voice notes, or reference links.
          </p>
        </div>
        <Badge variant={unreadCount > 0 ? 'pending' : 'approved'} dot>
          {unreadCount} pending doubt{unreadCount === 1 ? '' : 's'}
        </Badge>
      </div>

      {/* Filters */}
      <GlassCard strong padding="p-4 sm:p-5" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1.5 rounded-2xl border border-blue-100 bg-blue-50/70 p-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatus(tab.id);
                  setPage(1);
                }}
                className={`min-h-[38px] flex-1 sm:flex-none rounded-xl px-4 text-xs sm:text-sm font-bold transition-all ${
                  status === tab.id
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <div className="sm:col-span-3 lg:w-56">
              <Input
                icon={Search}
                placeholder="Search title or topic..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <div className="lg:w-36">
              <Select
                placeholder=""
                options={CLASS_OPTIONS}
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="lg:w-44">
              <Select
                placeholder=""
                options={SUBJECT_OPTIONS.map((s) => ({
                  value: s,
                  label: s === 'all' ? 'All Subjects' : s,
                }))}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : doubts.length === 0 ? (
          <EmptyState
            icon={HelpCircle}
            title="No doubts match this filter"
            description="New questions asked by students will show up here immediately."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {doubts.map((doubt) => (
              <button
                key={doubt._id}
                type="button"
                onClick={() => openDoubt(doubt)}
                className="w-full text-left rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <GlassCard
                  hover
                  padding="p-4"
                  className={`h-full flex flex-col justify-between gap-3 ${
                    !doubt.teacherSeen ? 'ring-1 ring-blue-300 bg-white/85' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {!doubt.teacherSeen && (
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600"
                            title="Unread doubt"
                            aria-label="Unread"
                          />
                        )}
                        <Avatar
                          name={doubt.student?.name || 'Student'}
                          src={doubt.student?.profilePhotoUrl || undefined}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {doubt.student?.name || 'Student'}
                          </p>
                          <p className="text-xs font-medium text-blue-600">
                            Class {doubt.class} &middot; {doubt.subject}
                          </p>
                        </div>
                      </div>
                      <Badge variant={statusVariant(doubt.status)} dot className="capitalize shrink-0">
                        {doubt.status}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-800 sm:text-base line-clamp-1">
                        {doubt.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{doubt.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px] font-medium text-slate-500">
                    <span>{formatDate(doubt.updatedAt || doubt.createdAt)}</span>
                    <span className="text-blue-600 font-semibold">
                      {doubt.messages?.length || 1} msg &middot; Tap to reply
                    </span>
                  </div>
                </GlassCard>
              </button>
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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
      </GlassCard>

      {/* Doubt Detail & Reply Modal */}
      <Modal
        isOpen={Boolean(selectedDoubt)}
        onClose={() => !sending && setSelectedDoubt(null)}
        title={selectedDoubt?.title || 'Doubt Details'}
        subtitle={
          selectedDoubt
            ? `${selectedDoubt.student?.name || 'Student'} · Class ${selectedDoubt.class} · ${selectedDoubt.subject}`
            : ''
        }
        size="xl"
      >
        {selectedDoubt && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={statusVariant(selectedDoubt.status)} dot className="capitalize">
                {selectedDoubt.status}
              </Badge>
              <div className="flex gap-2">
                {selectedDoubt.status !== 'solved' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={CheckCircle2}
                    onClick={() => handleToggleStatus('solved')}
                  >
                    Mark Solved
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleToggleStatus('pending')}
                  >
                    Reopen
                  </Button>
                )}
              </div>
            </div>

            {/* Thread */}
            <div className="max-h-[300px] space-y-3 overflow-y-auto rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 sm:p-4">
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
                      className={`flex flex-col ${isTeacher ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[80%] space-y-2 rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          isTeacher
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-blue-100 text-slate-800'
                        }`}
                      >
                        <p
                          className={`text-[11px] font-bold uppercase tracking-wider ${
                            isTeacher ? 'text-blue-100' : 'text-blue-600'
                          }`}
                        >
                          {isTeacher ? 'Your Reply' : selectedDoubt.student?.name || 'Student'}
                        </p>
                        {msg.text && <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>}

                        {msg.images?.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {msg.images.map((url) => (
                              <button
                                key={url}
                                type="button"
                                onClick={() => setLightboxUrl(resolveAssetUrl(url))}
                                className="overflow-hidden rounded-xl bg-white"
                              >
                                <img
                                  src={resolveAssetUrl(url)}
                                  alt="Attachment"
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
                            aria-label="Audio recording"
                          />
                        )}

                        {msg.link && (
                          <a
                            href={msg.link}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold underline ${
                              isTeacher ? 'text-white' : 'text-blue-600'
                            }`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Reference Link
                          </a>
                        )}

                        <p className={`text-[10px] ${isTeacher ? 'text-blue-100/80' : 'text-slate-400'}`}>
                          {formatDate(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply Composer */}
            <div className="space-y-4 border-t border-slate-200/70 pt-4">
              <h3 className="text-sm font-bold text-slate-800">Send a Reply</h3>
              <Textarea
                rows={3}
                placeholder="Write a clear explanation for the student..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />

              <Input
                icon={Link2}
                placeholder="Optional reference link (https://...)"
                value={replyLink}
                onChange={(e) => setReplyLink(e.target.value)}
              />

              <div className="space-y-2">
                {replyImages.length < 3 && (
                  <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-3.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    Attach Images ({replyImages.length}/3)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handlePickReplyImages}
                      className="sr-only"
                    />
                  </label>
                )}

                {replyImages.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {replyImages.map((img, idx) => (
                      <div
                        key={img.previewUrl}
                        className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200"
                      >
                        <img
                          src={img.previewUrl}
                          alt={`Reply preview ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveReplyImage(idx)}
                          aria-label="Remove image"
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <AudioRecorder key={recorderKey} onAudioChange={setReplyAudio} disabled={sending} />

              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  icon={Send}
                  loading={sending}
                  onClick={() => handleSendReply(false)}
                >
                  Send Reply
                </Button>
                <Button
                  type="button"
                  variant="success"
                  icon={CheckCircle2}
                  loading={sending}
                  onClick={() => handleSendReply(true)}
                >
                  Send &amp; Mark Solved
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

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
    </div>
  );
}
