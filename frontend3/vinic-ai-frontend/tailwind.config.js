/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'vinic-red': '#7f1d1d',
        'vinic-light': '#fef2f2',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}