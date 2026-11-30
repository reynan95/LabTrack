/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#f9fafb',
        surface: '#ffffff',
        ink: {
          DEFAULT: '#101828',
          secondary: '#475467',
          muted: '#667085',
        },
        brand: {
          DEFAULT: '#155dfc',
          hover: '#1249cc',
          soft: '#eff6ff',
          border: '#bfdbfe',
        },
      },
      boxShadow: {
        panel: '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        modal: '0 20px 44px -16px rgba(16, 24, 40, 0.18), 0 0 0 1px rgba(16, 24, 40, 0.06)',
      },
    },
  },
  plugins: [],
};
