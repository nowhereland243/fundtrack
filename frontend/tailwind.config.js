/** @type {import("tailwindcss").Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Luxury Fintech Secondary Accents (Upgraded from cheap warning amber/red)
        amber: {
          50: '#FDF9F2',
          100: '#FAF2E2',
          200: '#F4E2C2',
          300: '#ECCF9E',
          400: '#E5B869', // Champagne Ochre / Warm Dijon Gold
          500: '#D4A452',
          600: '#B88636',
          700: '#946622',
          800: '#734D16',
          900: '#4D310C',
        },
        rose: {
          50: '#FDF6F5',
          100: '#F9ECE8',
          200: '#F3D5CE',
          300: '#EABBB1',
          400: '#E07A5F', // Smoked Terracotta / Tuscan Clay
          500: '#D4674B',
          600: '#B85036',
          700: '#943D26',
          800: '#732D1A',
          900: '#4D1C0E',
        },
        red: {
          50: '#FDF6F5',
          100: '#F9ECE8',
          200: '#F3D5CE',
          300: '#EABBB1',
          400: '#E07A5F', // Harmonized with terracotta
          500: '#D4674B',
          600: '#B85036',
          700: '#943D26',
          800: '#732D1A',
          900: '#4D1C0E',
        },
        spade: {
          bg: "#0B180E",
          cardDark: "#132516",
          pine: "#162816",
          darkGreen: "#1B321E",
          mint: "#EBF5EC",
          mintLight: "#F2F9F3",
          mintHover: "#DFEEDE",
          lime: "#A3E635",
          limeBright: "#BEF264",
          limeDark: "#84CC16",
          chartreuse: "#96CB41",
          champagne: "#E5B869",
          terracotta: "#E07A5F",
          slate: "#334155",
          cobalt: "#3B48F6",
          surface: "#FFFFFF",
          subtleText: "#5E7160",
          contour: "rgba(163, 230, 53, 0.16)",
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      },
      boxShadow: {
        'spade': '0 20px 40px -15px rgba(0, 0, 0, 0.35)',
        'spade-card': '0 10px 30px -10px rgba(0, 0, 0, 0.1)',
        'spade-glow': '0 0 30px rgba(163, 230, 53, 0.18)',
      },
    },
  },
  plugins: [],
}
