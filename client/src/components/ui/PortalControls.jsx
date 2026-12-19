import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

const FONT_OPTIONS = [
  { label: 'A-', size: 14, desc: 'Compact' },
  { label: 'A', size: 16, desc: 'Default' },
  { label: 'A+', size: 18, desc: 'Large' },
];

export default function PortalControls() {
  const { resolvedTheme, toggleTheme, fontSize, setFontSize } = useTheme();
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const popoverRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!fontMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setFontMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setFontMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [fontMenuOpen]);

  const isDark = resolvedTheme === 'dark';

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {/* Font Size Popover Trigger (Aa) */}
      <div ref={popoverRef} className="relative">
        <button
          type="button"
          onClick={() => setFontMenuOpen((prev) => !prev)}
          aria-label="Adjust font size"
          aria-expanded={fontMenuOpen}
          title="Font size"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-white/75 text-sm font-bold text-slate-700 shadow-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
        >
          Aa
        </button>

        <AnimatePresence>
          {fontMenuOpen && (
            <motion.div
              role="menu"
              aria-label="Font size options"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="glass-card-strong absolute right-0 top-[52px] z-50 w-52 rounded-2xl p-2.5 shadow-glass-lg"
            >
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Text Size
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {FONT_OPTIONS.map((opt) => {
                  const active = fontSize === opt.size;
                  return (
                    <button
                      key={opt.size}
                      role="menuitemradio"
                      aria-checked={active}
                      type="button"
                      onClick={() => {
                        setFontSize(opt.size);
                        setFontMenuOpen(false);
                      }}
                      className={cn(
                        'flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-xs font-bold transition-all',
                        active
                          ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                          : 'border-slate-200/80 bg-white/70 text-slate-700 hover:bg-blue-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                      )}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={cn(
                          'text-[9px] font-medium',
                          active ? 'text-blue-100' : 'text-slate-400'
                        )}
                      >
                        {opt.size}px
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sun / Moon Animated Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Light mode' : 'Dark mode'}
        className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-white/70 bg-white/75 text-slate-700 shadow-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="sun"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -90, scale: 0.6 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 90, scale: 0.6 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-center"
            >
              <Sun className="h-5 w-5" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 90, scale: 0.6 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -90, scale: 0.6 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-center"
            >
              <Moon className="h-5 w-5" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
}

/**
 * Reusable preferences panel for Settings modals (theme: light/dark/system + font size).
 */
export function ThemePreferencesSection() {
  const { theme, setTheme, fontSize, setFontSize } = useTheme();

  const themeOptions = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Appearance
        </p>
        <div className="grid grid-cols-3 gap-2">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={cn(
                  'flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-all',
                  active
                    ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white/70 text-slate-700 hover:bg-blue-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Font Size
        </p>
        <div className="grid grid-cols-3 gap-2">
          {FONT_OPTIONS.map((opt) => {
            const active = fontSize === opt.size;
            return (
              <button
                key={opt.size}
                type="button"
                onClick={() => setFontSize(opt.size)}
                className={cn(
                  'flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-xs font-semibold transition-all',
                  active
                    ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white/70 text-slate-700 hover:bg-blue-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                )}
              >
                <span className="font-bold">{opt.label}</span>
                <span className={cn('text-[10px]', active ? 'text-blue-100' : 'text-slate-400')}>
                  {opt.desc} ({opt.size}px)
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
