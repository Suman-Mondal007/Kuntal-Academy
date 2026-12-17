import { useRef } from 'react';
import { cn } from '../../utils/cn';

export default function OtpInput({
  length = 6,
  value = '',
  onChange,
  disabled = false,
  error = '',
}) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const focusBox = (idx) => {
    const el = inputRefs.current[idx];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleChange = (idx, raw) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[idx] = '';
      onChange?.(next.join(''));
      return;
    }

    // Handle multi-digit paste or fast typing
    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && idx + i < length; i++) {
        next[idx + i] = cleaned[i];
      }
      onChange?.(next.join(''));
      const nextFocus = Math.min(idx + cleaned.length, length - 1);
      focusBox(nextFocus);
      return;
    }

    const next = [...digits];
    next[idx] = cleaned;
    onChange?.(next.join(''));

    if (idx < length - 1) {
      focusBox(idx + 1);
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      if (digits[idx]) {
        const next = [...digits];
        next[idx] = '';
        onChange?.(next.join(''));
      } else if (idx > 0) {
        const next = [...digits];
        next[idx - 1] = '';
        onChange?.(next.join(''));
        focusBox(idx - 1);
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      focusBox(idx - 1);
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      e.preventDefault();
      focusBox(idx + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange?.(pasted);
    focusBox(Math.min(pasted.length, length - 1));
  };

  return (
    <div className="space-y-2">
      <div
        className="flex items-center justify-between gap-1.5 sm:gap-2.5"
        role="group"
        aria-label="One-time verification code"
      >
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            disabled={disabled}
            value={digit}
            aria-label={`OTP digit ${idx + 1} of ${length}`}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={cn(
              'h-12 w-11 sm:h-14 sm:w-12 rounded-xl border bg-white/85 text-center text-lg sm:text-xl font-bold text-slate-800',
              'backdrop-blur-md transition-all duration-200 focus:bg-white focus:outline-none focus:ring-2',
              error
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                : digit
                ? 'border-blue-400 bg-blue-50/40 focus:border-blue-500 focus:ring-blue-500/30'
                : 'border-slate-200/90 hover:border-blue-300 focus:border-blue-500 focus:ring-blue-500/30',
              'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400'
            )}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
