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
          50: '#e8f5ee',
          100: '#dff4ea',
          200: '#a7e3c6',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10a981',
          600: '#0a7e5e',
          700: '#086b50',
          800: '#064e3b',
          900: '#033528',
        },
        saffron: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        teal: {
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
        },
        canvas: '#f5f8f6',
        surface: {
          DEFAULT: '#ffffff',
          subtle: '#f5f8f6',
          muted: '#eaf2ee',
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
        xl: '14px',
        '2xl': '18px',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        card: '0 2px 10px -2px rgba(8, 107, 80, 0.07), 0 1px 3px 0 rgba(16, 24, 40, 0.04)',
        elevated:
          '0 12px 28px -6px rgba(8, 107, 80, 0.14), 0 4px 10px -2px rgba(16, 24, 40, 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
