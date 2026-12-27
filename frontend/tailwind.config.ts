import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          ink: '#111110',
          charcoal: '#292724',
          surface: '#F7F6F3',
          stone: '#EFEDE8',
          border: '#E6E4DE',
          muted: '#6B665F',
          subtle: '#9A948C',
          // Refined accents (kept for admin dashboard compatibility & subtle status indicators)
          blue: '#1E40AF',
          'blue-dark': '#1E3A8A',
          'blue-light': '#EEF2FF',
          orange: '#B45309',
          'orange-dark': '#92400E',
          'orange-light': '#FEF3C7',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
      },
      boxShadow: {
        editorial: '0 2px 12px rgba(17, 17, 16, 0.04)',
        'editorial-hover': '0 16px 40px rgba(17, 17, 16, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
