/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F7F5',
        surface: '#ffffff',
        ink: '#0f172a', // slate-900
        veg: '#0F8A3B',
        nonVeg: '#B3261E',
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        },
        status: {
          placed: '#f59e0b', // amber
          with_staff: '#0ea5e9', // sky
          ready: '#10b981', // emerald
          served: '#64748b', // slate
          cancelled: '#f43f5e', // rose
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Noto Sans"',
          '"Noto Sans Devanagari"',
          'sans-serif',
        ],
      },
      fontSize: {
        12: ['0.75rem', { lineHeight: '1rem' }],
        14: ['0.875rem', { lineHeight: '1.25rem' }],
        16: ['1rem', { lineHeight: '1.5rem' }],
        18: ['1.125rem', { lineHeight: '1.625rem' }],
        20: ['1.25rem', { lineHeight: '1.75rem' }],
        24: ['1.5rem', { lineHeight: '2rem' }],
        30: ['1.875rem', { lineHeight: '2.25rem' }],
      },
      borderRadius: {
        'sm': '6px',
        DEFAULT: '8px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '20px',
        '3xl': '24px',
        'radius-8': '8px',
        'radius-12': '12px',
        'radius-16': '16px',
        'radius-24': '24px',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 4px 12px 0 rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        'drawer': '-4px 0 24px -2px rgba(15, 23, 42, 0.12)',
        'sheet': '0 -4px 24px -2px rgba(15, 23, 42, 0.12)',
        'modal': '0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.08)',
        'bump': '0 10px 15px -3px rgba(234, 88, 12, 0.25)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(249, 115, 22, 0.5)' },
          '70%': { boxShadow: '0 0 0 8px rgba(249, 115, 22, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(249, 115, 22, 0)' },
        },
        checkDraw: {
          '0%': { strokeDashoffset: '48' },
          '100%': { strokeDashoffset: '0' },
        },
        bump: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.15)' },
        },
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 200ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-in-up': 'fadeInUp 200ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'scale-in': 'scaleIn 150ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-in-right': 'slideInRight 300ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-up': 'slideUp 300ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'shimmer': 'shimmer 1.5s infinite linear',
        'pulse-ring': 'pulseRing 1.5s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        'check-draw': 'checkDraw 300ms ease-out forwards',
        'bump': 'bump 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        'toast-in': 'toastIn 200ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
}
