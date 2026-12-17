import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import Logo from './Logo';
import { cn } from '../../utils/cn';

export default function Navbar({
  links = [],
  rightActions = null,
  mobileExtra = null,
  logoTo = '/',
  className,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full border-b border-white/55 bg-white/65 backdrop-blur-xl',
        'shadow-[0_4px_24px_rgba(37,99,235,0.06)]',
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Logo to={logoTo} />

        {/* Desktop Links */}
        {links.length > 0 && (
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {links.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="min-h-[44px] inline-flex items-center rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-blue-50/70 hover:text-blue-700"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">{rightActions}</div>

        {/* Mobile Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          {mobileExtra}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-white/75 text-slate-700 shadow-sm transition-colors hover:bg-blue-50"
          >
            {drawerOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-white/60 bg-white/90 backdrop-blur-xl md:hidden"
          >
            <div className="space-y-2 px-4 py-4">
              {links.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  {item.label}
                </a>
              ))}
              {rightActions && (
                <div
                  className="flex flex-col gap-2 pt-2 border-t border-slate-200/70"
                  onClick={() => setDrawerOpen(false)}
                >
                  {rightActions}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
