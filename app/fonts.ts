import { Merriweather, Mukta, Plus_Jakarta_Sans } from 'next/font/google';

export const mukta = Mukta({
	weight: ['200', '300', '400', '500', '600', '700'],
	variable: '--font-mukta',
	subsets: ['latin'],
	display: 'swap',
	preload: true,
});

export const merryWeather = Merriweather({
	weight: ['300', '400', '700', '900'],
	variable: '--font-merriweather',
	subsets: ['latin'],
	display: 'swap',
	preload: true,
});

// The RotexAI brand face. Only full-layout posts use it, so it is not preloaded.
export const jakarta = Plus_Jakarta_Sans({
	variable: '--font-jakarta',
	subsets: ['latin', 'vietnamese'],
	display: 'swap',
	preload: false,
});
