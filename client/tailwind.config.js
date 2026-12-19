/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          start: 'var(--color-bg-start)',
          mid: 'var(--color-bg-mid)',
          end: 'var(--color-bg-end)',
        },
        primary: {
          DEFAULT: 'var(--color-primary)',
          dark: 'var(--color-primary-dark)',
          light: 'var(--color-primary-light)',
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
        },
        accent: {
          sky: 'var(--color-accent-sky)',
          indigo: 'var(--color-accent-indigo)',
        },
        surface: {
          glass: 'var(--color-glass-bg)',
          border: 'var(--color-glass-border)',
        },
        ink: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
        },
        semantic: {
          success: 'var(--color-success)',
          warning: 'var(--color-warning)',
          danger: 'var(--color-danger)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(37, 99, 235, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04)',
        'glass-lg': '0 20px 50px rgba(37, 99, 235, 0.12), 0 4px 12px rgba(15, 23, 42, 0.04)',
        'primary-glow': '0 8px 24px -4px rgba(37, 99, 235, 0.42)',
        'primary-glow-lg': '0 14px 30px -4px rgba(37, 99, 235, 0.5)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      animation: {
        'blob-slow': 'blobFloat 18s ease-in-out infinite',
        'blob-slower': 'blobFloatReverse 24s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite',
      },
      keyframes: {
        blobFloat: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '33%': { transform: 'translate(24px, -32px) scale(1.06)' },
          '66%': { transform: 'translate(-20px, 18px) scale(0.95)' },
        },
        blobFloatReverse: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '33%': { transform: 'translate(-28px, 24px) scale(1.05)' },
          '66%': { transform: 'translate(22px, -24px) scale(0.96)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
