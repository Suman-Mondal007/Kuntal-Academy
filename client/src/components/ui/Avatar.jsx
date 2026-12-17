import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Avatar({ name = '', src, size = 'md', className }) {
  const sizeClass = SIZES[size] || SIZES.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Profile avatar'}
        className={cn(
          'rounded-full object-cover ring-2 ring-white shadow-sm shrink-0',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Avatar'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm ring-2 ring-white/80',
        'bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600',
        sizeClass,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
