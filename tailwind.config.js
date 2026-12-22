/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          500: '#14b8a6',
          600: '#0d9488',
          900: '#134e4a',
        },
        danger: {
          500: '#ef4444',
          600: '#dc2626',
        },
        success: {
          500: '#22c55e',
          600: '#16a34a',
        },
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      fontSize: {
        'touch-xl': ['1.5rem', { lineHeight: '2rem' }],
        'touch-2xl': ['2rem', { lineHeight: '2.5rem' }],
        'touch-3xl': ['3rem', { lineHeight: '3.5rem' }],
        'touch-4xl': ['4rem', { lineHeight: '4.5rem' }],
        'touch-5xl': ['5rem', { lineHeight: '5.5rem' }],
        'touch-6xl': ['6rem', { lineHeight: '6.5rem' }],
      },
      spacing: {
        'touch': '1.5rem',
        'touch-xl': '2rem',
        'touch-2xl': '3rem',
      },
    },
  },
  plugins: [],
}
