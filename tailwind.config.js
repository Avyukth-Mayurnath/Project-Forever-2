/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#04070F',
          900: '#070D1B',
          850: '#0B1426',
          800: '#101C36',
          700: '#182745',
          600: '#22355C',
          500: '#31476F',
        },
        ivory: {
          DEFAULT: '#F3EDDF',
          soft: '#EFE7D4',
          dim: '#D9CFB8',
        },
        cream: '#E7DCC4',
        champagne: {
          DEFAULT: '#C9A961',
          bright: '#E3C87F',
          deep: '#9A7D3F',
          faint: '#6B5A32',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'Avenir', 'Helvetica', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.35em',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slowZoom: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.08)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        doorLeft: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        doorRight: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(100%)' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) both',
        fadeIn: 'fadeIn 1s ease both',
        slowZoom: 'slowZoom 24s ease-in-out infinite alternate',
        shimmer: 'shimmer 3.5s linear infinite',
        doorLeft: 'doorLeft 1.6s cubic-bezier(0.7, 0, 0.3, 1) both',
        doorRight: 'doorRight 1.6s cubic-bezier(0.7, 0, 0.3, 1) both',
        glowPulse: 'glowPulse 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
