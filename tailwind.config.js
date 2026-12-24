/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          deep: '#071B35',
          night: '#0B1424',
          obsidian: '#080B10',
          light: '#102A4C',
        },
        gold: {
          DEFAULT: '#C8A45D',
          light: '#DFC386',
          dark: '#9E7D3B',
          muted: 'rgba(200, 164, 93, 0.15)',
        },
        ivory: '#F5F3EF',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'gala-gradient': 'linear-gradient(135deg, #071B35 0%, #0B1424 55%, #080B10 100%)',
        'gold-shimmer': 'linear-gradient(90deg, #9E7D3B 0%, #DFC386 50%, #C8A45D 100%)',
      },
    },
  },
  plugins: [],
};
