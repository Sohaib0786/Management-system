/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        ink: { 950: '#0c1d21', 900: '#102a30', 800: '#17363d', 700: '#21454d', 300: '#9db8bd' },
        paper: '#f2f5f6',
      },
    },
  },
  plugins: [],
};
