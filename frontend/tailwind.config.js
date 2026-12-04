/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sciDark: '#0a0a1f',
        neonCyan: '#00f5ff',
        neonPurple: '#a78bfa',
        textSoft: '#e0f2fe',
        glassBg: 'rgba(10, 10, 31, 0.65)',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        exo: ['"Exo 2"', 'sans-serif'],
      },
      boxShadow: {
        'glow-cyan': '0 0 15px 2px rgba(0, 245, 255, 0.4)',
        'glow-purple': '0 0 15px 2px rgba(167, 139, 250, 0.4)',
      },
      animation: {
        'glow-pulse': 'glow 3s ease-in-out infinite',
        'slide-down-rapid': 'slideDown 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
      keyframes: {
        glow: {
          '0%, 100%': { opacity: '0.8', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        shine: {
          '100%': { transform: 'translateX(300%)' }
        },
        slideDown: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        }
      }
    },
  },
  plugins: [],
}
