import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: '#EFE5D2',
        tan: '#D8C4A3',
        offwhite: '#FAF7F2',
        olive: '#596642',
        forest: '#3F4A33',
        charcoal: '#2D2A26',
        terracotta: '#B26E5A',
        moss: '#89906D',
      },
      boxShadow: {
        soft: '0 8px 30px rgba(45, 42, 38, 0.08)',
      },
      borderRadius: {
        xl2: '1rem',
      },
      fontFamily: {
        sans: ['"Avenir Next"', '"Segoe UI"', 'ui-sans-serif', 'system-ui'],
      },
    },
  },
  plugins: [],
};

export default config;
