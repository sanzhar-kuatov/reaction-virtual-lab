import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B2545', 50: '#EEF2F8', 100: '#D9E1EE', 200: '#B3C3DC', 400: '#4C6A96', 600: '#1A3A66', 700: '#13305A', 800: '#0B2545', 900: '#071A33' },
        teal: { DEFAULT: '#0A7C70', 50: '#E7F7F5', 100: '#C6EDE8', 500: '#0A7C70', 600: '#086A5F', 700: '#065A50' },
        canvas: '#F6F8FB',
        ink: { DEFAULT: '#1B2433', soft: '#4A5568', mute: '#526073' },
        stage: { predict: '#2563EB', observe: '#B45309', compare: '#15803D', justify: '#7C3AED' },
        line: '#E2E8F0',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'] },
      borderRadius: { card: '14px' },
      boxShadow: {
        card: '0 1px 2px rgba(11,37,69,0.06), 0 4px 16px rgba(11,37,69,0.06)',
        lift: '0 2px 4px rgba(11,37,69,0.08), 0 12px 32px rgba(11,37,69,0.10)',
      },
    },
  },
  plugins: [],
} satisfies Config;
