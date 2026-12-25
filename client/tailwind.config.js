/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Archivo Black"', 'Impact', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        paper: '#F5F0E6',
        card: '#FFFDF7',
        ink: '#1A1917',
        charcoal: '#191816',
        graphite: '#24221F',
        cream: '#EFE9DC',
        turquesa: '#2A9D8F',
        ladrillo: '#C84B31',
        ocre: '#E9B44C',
        nopal: '#2D6A4F',
      },
    },
  },
  plugins: [],
};
