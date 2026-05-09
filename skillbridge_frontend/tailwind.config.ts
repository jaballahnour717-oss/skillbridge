import type { Config } from 'tailwindcss'

const config: Config = {
content: [
'./pages/**/*.{js,ts,jsx,tsx,mdx}',
'./components/**/*.{js,ts,jsx,tsx,mdx}',
'./app/**/*.{js,ts,jsx,tsx,mdx}',
],
theme: {
extend: {
fontFamily: {
syne: ['var(--font-syne)', 'sans-serif'],
dm: ['var(--font-dm-sans)', 'sans-serif'],
},
colors: {
bg: '#0a0f1e',
surface: '#111827',
accent: '#00d4aa',
indigo: '#6366f1',
amber: '#f59e0b',
muted: '#94a3b8',
},
},
},
plugins: [],
}

export default config
