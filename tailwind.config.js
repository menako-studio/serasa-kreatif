/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Brand Colors - Serasa Kreatif Identity
        primary: '#04104b', // Deep navy - main brand color
        'primary-dark': '#020522', // Darker navy for depth
        'brand-teal': '#00d6b6', // Signature teal from logo
        // Text-safe variants (WCAG AA on white: >= 4.5:1). Use these for small text on light
        // surfaces; the base pink/teal fail there (4.0:1 and 1.9:1).
        'brand-teal-text': '#007a68',
        'brand-pink': '#f002a3', // Brand pink — fills, borders, large display text
        'brand-pink-text': '#c8008a',
        'brand-yellow': '#fdcd10', // Data highlights on navy / pink only, never on white
        'brand-teal-600': '#00b388', // Darker teal for hover states
        'brand-accent': '#00f0c4', // Bright accent
        accent: '#00d6b6',

        // Supporting Palette
        'brand-blue': '#0A1F44', // Alternative dark blue
        'brand-orange': '#FF6B35', // Energy color for CTAs
        'brand-purple': '#6C63FF', // Modern tech vibe

        // Neutrals
        danger: '#ff4d4f',
        neutral: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      spacing: {
        18: '4.5rem',
        88: '22rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.6s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
export default config
