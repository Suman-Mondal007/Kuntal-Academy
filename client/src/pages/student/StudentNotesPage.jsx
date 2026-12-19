import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ExternalLink, FileText, Image as ImageIcon, Link2, Search } from 'lucide-react';
import { Badge, EmptyState, GlassCard, Input, SkeletonCard } from '../../components/ui';
import { studentApi } from '../../services/studentApi';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';

function isNew(createdAt) {
  if (!createdAt) return false;
  return Date.now() - new Date(createdAt).getTime() < 7 * 24 * 60 * 60 * 1000;
}

export default function StudentNotesPage() {
  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(id);
  }, [searchInput]);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.listNotes({ subject, search: debouncedSearch });
      setNotes(res.data?.data?.notes || []);
      setSubjects(res.data?.data?.subjects || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load study notes.'));
    } finally {
      setLoading(false);
    }
  }, [subject, debouncedSearch]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
            Notes &amp; Study Material
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Chapter-wise PDFs, worksheets, and reference links for your class.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Input
            icon={Search}
            placeholder="Search notes or chapter..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      {subjects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {['all', ...subjects].map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubject(sub)}
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-all ${
                subject === sub
                  ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                  : 'border-white/75 bg-white/70 text-slate-600 hover:bg-blue-50'
              }`}
            >
              {sub === 'all' ? 'All Subjects' : sub}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notes available yet"
          description="Your teacher will upload chapter notes and worksheets here soon."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notes.map((note) => {
            const Icon =
              note.fileType === 'link' ? Link2 : note.fileType === 'image' ? ImageIcon : FileText;
            const targetUrl =
              note.fileType === 'link' ? note.externalLink : resolveAssetUrl(note.fileUrl);

            return (
              <GlassCard key={note._id} strong hover className="student-glass-hover flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="sky">{note.subject}</Badge>
                      {isNew(note.createdAt) && <Badge variant="approved">New</Badge>}
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-800">{note.title}</h2>
                  {note.chapter && (
                    <p className="text-xs font-semibold text-blue-600">Chapter: {note.chapter}</p>
                  )}
                  {note.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{note.description}</p>
                  )}
                </div>

                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {note.fileType === 'link' ? 'Open Resource Link' : 'View / Download'}
                </a>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
