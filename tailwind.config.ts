import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        floatUp: {
          '0%': { opacity: '1', transform: 'translate(-50%, 0) scale(0.95)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -64px) scale(1.12)' },
        },
      },
      animation: {
        'float-up': 'floatUp 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
} satisfies Config;
