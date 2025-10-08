/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      colors: {
        surface: '#0A0A0C',
        panel: '#111117',
        accent: '#7C6CFA',
        accentMuted: '#453C9E',
        success: '#4FB477',
        danger: '#F25F5C'
      },
      boxShadow: {
        floating: '0 20px 45px rgba(0, 0, 0, 0.45)'
      }
    }
  },
  plugins: []
};
