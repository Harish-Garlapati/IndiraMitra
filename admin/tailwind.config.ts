/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: ['class'],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#047857',
          700: '#065f46',
          800: '#064e3b',
          900: '#022c22',
        },
        teal: {
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
        },
        canvas: '#f7f8f7',
        surface: {
          DEFAULT: '#ffffff',
          subtle: '#f4f6f5',
          muted: '#eef2f0',
        },
        ink: {
          primary: '#101828',
          secondary: '#475467',
          muted: '#667085',
        },
        line: {
          DEFAULT: '#e4e7ec',
          strong: '#d0d5dd',
        },
      },
      fontFamily: {
        sans: [
          'var(--font-inter)',
          'var(--font-telugu)',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        card: '0 1px 3px 0 rgba(16, 24, 40, 0.05), 0 1px 2px -1px rgba(16, 24, 40, 0.04)',
        elevated:
          '0 12px 24px -4px rgba(16, 24, 40, 0.08), 0 4px 8px -2px rgba(16, 24, 40, 0.03)',
      },
    },
  },
  plugins: [],
};

export default config;
