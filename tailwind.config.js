/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF8F1',
        ink: '#1C242B',
        sage: '#5E8C72',
        emeraldSoft: '#6EA888',
        sand: '#B8924A',
        coralSoft: '#C26D5B',
        skyCalm: '#4E8098',
        violetNight: '#7E6B9E',
        nightBg: '#0B0F14',
        nightCard: '#14171A',
      },
    },
  },
  plugins: [],
};
