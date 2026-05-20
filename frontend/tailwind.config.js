/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
  safelist: [
    { pattern: /(bg|border|text)-(slate|blue|emerald|amber|rose|violet|pink|teal)-(50|100|300|500|700)/ },
  ],
};
