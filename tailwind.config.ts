import type { Config } from "tailwindcss";

// The site is black and white, in a Light and a Dark look picked on the page. White, black and every grey come from
// colours set on <html> (see globals.css), so each class follows the look: "white" is the paper, "black" is the ink,
// and the greys run from just off the paper (50) to just off the ink (950)
const shade = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const greys = Object.fromEntries(
  [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((step) => [step, shade(`grey-${step}`)])
);

export default {
    darkMode: ["class"],
    content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			background: 'var(--background)',
  			foreground: 'var(--foreground)',
  			white: shade('paper-rgb'),
  			black: shade('ink-rgb'),
  			neutral: greys,
  			gray: greys,
  			slate: greys,
  			zinc: greys,
  			stone: greys
  		},
  		// Square corners and no shadows: things sit on the page, marked out by hairlines. Only full circles stay round
  		borderRadius: {
  			none: '0',
  			sm: '0',
  			DEFAULT: '0',
  			md: '0',
  			lg: '0',
  			xl: '0',
  			'2xl': '0',
  			'3xl': '0'
  		},
  		boxShadow: {
  			sm: 'none',
  			DEFAULT: 'none',
  			md: 'none',
  			lg: 'none',
  			xl: 'none',
  			'2xl': 'none',
  			inner: 'none'
  		},
  		fontFamily: {
  			sans: ['var(--font)'],
  			mono: ['var(--font-code)']
  		},
  		animation: {
  			meteor: 'meteor 5s linear infinite',
			fadein: 'fadein ease 1000ms',
			enterleft: 'enterleft ease 1000s',
			enterright: 'enterright ease 1000s'
  		},
  		keyframes: {
  			meteor: {
  				'0%': {
  					transform: 'rotate(315deg) translateX(0)',
  					opacity: '1'
  				},
  				'70%': {
  					opacity: '1'
  				},
  				'100%': {
  					transform: 'rotate(315deg) translateX(-500px)',
  					opacity: '0'
  				}
  			},
			fadein:{
				from:{
					opacity:'0'
				},
				to:{
					opacity:'1'
				}
			},
			enterleft:{
				from:{
					transform: 'translateX(-100%)'
				},
				to:{
					transform: 'translateX(0px)'
				}
			},
			enterright:{
				from:{
					transform: 'translateX(50%)'
				},
				to:{
					transform: 'translateX(0px)'
				}
			}
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
