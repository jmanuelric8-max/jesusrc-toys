/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        corporativo: {
          azul: '#0F172A',
          rojo: '#E11D48',
          amarillo: '#F59E0B',
          gris: '#F8FAFC'
        }
      }
    },
  },
  plugins: [],
}