/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        nafsi: {
          bg: '#050914',
          surface: '#0B1325',
          card: '#111C35',
          border: '#1E2D4F',
          gold: '#F5C451',
          sky: '#38BDF8',
          emerald: '#34D399',
          violet: '#A78BFA',
        },
      },
    },
  },
  plugins: [],
};
