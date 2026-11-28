/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['"IBM Plex Sans"', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        brand: {
          50: '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490',
          800: '#155e75',
          900: '#164e63',
          950: '#083344',
        },
        hospital: {
          blue: '#0284c7',
          teal: '#0d9488',
          navy: '#0f172a',
          surface: '#f8fafc',
          border: '#e2e8f0',
        },
        status: {
          waiting: {
            bg: '#fffbeb',
            text: '#b45309',
            border: '#fde68a',
            badge: '#f59e0b',
          },
          checkedIn: {
            bg: '#eff6ff',
            text: '#1d4ed8',
            border: '#bfdbfe',
            badge: '#3b82f6',
          },
          called: {
            bg: '#f5f3ff',
            text: '#6d28d9',
            border: '#ddd6fe',
            badge: '#8b5cf6',
          },
          inProgress: {
            bg: '#ecfdf5',
            text: '#047857',
            border: '#a7f3d0',
            badge: '#10b981',
          },
          completed: {
            bg: '#f1f5f9',
            text: '#475569',
            border: '#cbd5e1',
            badge: '#64748b',
          },
          skipped: {
            bg: '#fff7ed',
            text: '#c2410c',
            border: '#ffedd5',
            badge: '#f97316',
          },
          cancelled: {
            bg: '#fef2f2',
            text: '#b91c1c',
            border: '#fecaca',
            badge: '#ef4444',
          },
        }
      },
      boxShadow: {
        'stub': '0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
        'stub-hover': '0 10px 25px -3px rgba(15, 23, 42, 0.12), 0 4px 10px -2px rgba(15, 23, 42, 0.06)',
        'glow-teal': '0 0 20px -5px rgba(13, 148, 136, 0.4)',
        'glow-violet': '0 0 25px -5px rgba(139, 92, 246, 0.45)',
      }
    },
  },
  plugins: [],
}

