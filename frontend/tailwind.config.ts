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
          50: '#eef5f1',
          100: '#dcece3',
          200: '#b8d7c5',
          300: '#8ac0a3',
          400: '#37b892',
          500: '#10a981',
          600: '#0a7358',
          700: '#075b46',
          800: '#054434',
          900: '#032e23',
        },
        saffron: {
          50: '#fdf6e7',
          100: '#f9ebd0',
          200: '#f2dec0',
          400: '#e8b968',
          500: '#d99a38',
          600: '#b87d22',
          700: '#8a5a10',
        },
        teal: {
          600: '#0a7358',
          700: '#075b46',
          800: '#054434',
        },
        canvas: '#f7f5ef',
        surface: {
          DEFAULT: '#ffffff',
          subtle: '#faf8f3',
          muted: '#dcece3',
        },
        ink: {
          primary: '#263b33',
          secondary: '#496057',
          muted: '#6c7f78',
        },
        line: {
          DEFAULT: '#e8dcd0',
          strong: '#d6c6b6',
        },
      },
      fontFamily: {
        display: [
          'var(--font-manrope)',
          'var(--font-telugu)',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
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
        sm: '8px',
        md: '10px',
        lg: '14px',
        xl: '18px',
        '2xl': '20px',
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(38, 59, 51, 0.03)',
        xs: '0 1px 3px 0 rgba(38, 59, 51, 0.04)',
        card: '0 2px 12px -2px rgba(38, 59, 51, 0.06), 0 1px 3px 0 rgba(38, 59, 51, 0.03)',
        elevated:
          '0 14px 28px -8px rgba(7, 91, 70, 0.24), 0 4px 10px -2px rgba(7, 91, 70, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
