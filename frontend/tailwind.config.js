/** @type {import('tailwindcss').Config} */
// Palette ARYMAK : à modifier ici pour changer les couleurs de toute l'application
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#050b1c', 900: '#08112a', 800: '#0c1a3a', 700: '#13244d', 600: '#1c3263' },
        brand: { DEFAULT: '#1e8bff', cyan: '#19e3c1', green: '#22d36b', amber: '#f5a524', violet: '#7c4dff', red: '#ff5a67' },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      boxShadow: { glow: '0 0 30px rgba(30,139,255,.35)' },
    },
  },
  plugins: [],
}
