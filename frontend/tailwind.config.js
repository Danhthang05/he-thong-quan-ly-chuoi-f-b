/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        kf: {
          cream: '#FFF2D6',
          creamDeep: '#FBE5BC',
          plum: '#2D0E29',
          plumSoft: '#43183D',
          crimson: '#C0321B',
          crimsonDark: '#A02613',
          orange: '#FF8420',
          orangeDark: '#E56D0E',
          green: '#0E7647',
          greenDark: '#0A5D37',
          amber: '#FFCA40',
          amberDark: '#F0B622',
          blush: '#FDE6E1',
          ink: '#1E1412',
          muted: '#6B5C54',
          blue: '#1663A8',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 10px rgba(45, 14, 41, 0.06)',
        lift: '0 8px 24px rgba(45, 14, 41, 0.12)',
      },
    },
  },
  plugins: [],
};
