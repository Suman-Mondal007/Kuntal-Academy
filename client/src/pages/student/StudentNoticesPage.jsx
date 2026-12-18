import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bell,
  ExternalLink,
  Paperclip,
  Pin,
  Search,
} from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  GlassCard,
  Input,
  Modal,
  SkeletonCard,
} from '../../components/ui';
import { api, getErrorMessage, resolveAssetUrl } from '../../services/api';

const CATEGORIES = ['all', 'General', 'Exam', 'Holiday', 'Fees', 'Event'];

const CATEGORY_VARIANTS = {
  General: 'neutral',
  Exam: 'indigo',
  Holiday: 'approved',
  Fees: 'pending',
  Event: 'sky',
};

function formatDate(val) {
  if (!val) return '';
  return new Date(val).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function StudentNoticesPage() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeNotice, setActiveNotice] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(id);
  }, [searchInput]);

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/student/notices', {
        params: { category, search: debouncedSearch },
      });
      setNotices(res.data?.data?.notices || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load notices.'));
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const handleOpenNotice = async (notice) => {
    setActiveNotice(notice);
    if (!notice.isRead) {
      try {
        await api.patch(`/student/notices/${notice._id}/read`);
        setNotices((prev) =>
          prev.map((n) => (n._id === notice._id ? { ...n, isRead: true } : n))
        );
      } catch {
        // Non-blocking read mark
      }
    }
  };

  const isImageAttachment = (url = '') => /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Notice Board
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Important announcements, exam dates, and holiday updates from your teacher.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Input
            icon={Search}
            placeholder="Search notices..."
            aria-label="Search notices"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter notices by category"
        className="flex flex-wrap gap-2"
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] rounded-full border px-4 text-xs sm:text-sm font-semibold transition-all ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                  : 'border-white/75 bg-white/70 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {cat === 'all' ? 'All' : cat}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : notices.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notices found"
          description={
            category === 'all' && !debouncedSearch
              ? 'Announcements posted by your teacher will show up here.'
              : 'Try switching categories or clearing your search.'
          }
          action={
            (category !== 'all' || debouncedSearch) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setCategory('all');
                  setSearchInput('');
                }}
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notices.map((notice) => (
            <button
              key={notice._id}
              type="button"
              onClick={() => handleOpenNotice(notice)}
              className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-2xl"
            >
              <GlassCard
                strong
                hover
                className={`h-full flex flex-col justify-between gap-3 ${
                  notice.isImportant ? 'ring-1 ring-rose-200/90' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!notice.isRead && (
                        <span
                          className="h-2.5 w-2.5 rounded-full bg-blue-600 shrink-0"
                          title="Unread notice"
                          aria-label="Unread"
                        />
                      )}
                      {notice.isImportant && (
                        <Badge variant="rejected" icon={Pin}>
                          Important
                        </Badge>
                      )}
                      <Badge variant={CATEGORY_VARIANTS[notice.category] || 'neutral'}>
                        {notice.category}
                      </Badge>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-slate-500">
                      {formatDate(notice.createdAt)}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-slate-800 sm:text-lg line-clamp-2">
                    {notice.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {notice.content}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs font-semibold">
                  <span className="text-blue-600">
                    {notice.attachmentUrl ? (
                      <span className="inline-flex items-center gap-1">
                        <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                        Attachment included
                      </span>
                    ) : (
                      'Tap to read'
                    )}
                  </span>
                  <span className={notice.isRead ? 'text-slate-400' : 'text-blue-700'}>
                    {notice.isRead ? 'Read' : 'New'}
                  </span>
                </div>
              </GlassCard>
            </button>
          ))}
        </div>
      )}

      {/* Notice Detail Modal */}
      <Modal
        isOpen={Boolean(activeNotice)}
        onClose={() => setActiveNotice(null)}
        title={activeNotice?.title || 'Notice'}
        subtitle={activeNotice ? `Posted on ${formatDate(activeNotice.createdAt)}` : ''}
        size="lg"
      >
        {activeNotice && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {activeNotice.isImportant && (
                <Badge variant="rejected" icon={Pin}>
                  Important
                </Badge>
              )}
              <Badge variant={CATEGORY_VARIANTS[activeNotice.category] || 'neutral'}>
                {activeNotice.category}
              </Badge>
            </div>

            <div className="rounded-2xl border border-white/80 bg-white/75 p-4 sm:p-5">
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {activeNotice.content}
              </p>
            </div>

            {activeNotice.attachmentUrl && (
              <div className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                {isImageAttachment(activeNotice.attachmentUrl) && (
                  <img
                    src={resolveAssetUrl(activeNotice.attachmentUrl)}
                    alt={activeNotice.attachmentName || 'Notice attachment'}
                    loading="lazy"
                    className="max-h-[340px] w-full rounded-xl object-contain bg-white"
                  />
                )}
                <a
                  href={resolveAssetUrl(activeNotice.attachmentUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                  <span>{activeNotice.attachmentName || 'Open Attachment'}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
