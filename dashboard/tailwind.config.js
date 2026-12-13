import { createRequire } from 'module';
const require = createRequire(import.meta.url);

export default /** @type {import('tailwindcss').Config} */ {
	content: ['./src/**/*.{html,svelte,js,ts}'],
	theme: {
		extend: {}
	},
	plugins: [require('daisyui')]
};
