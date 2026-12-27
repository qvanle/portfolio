import type { PostScript } from '../data/posts';
import type { Language } from '../data/site-copy';

/** What a post's `script.js` default export receives. */
export interface PostScriptContext {
	/** The article's own element; query inside it, not the whole document. */
	root: HTMLElement;
	lang: Language;
	/** True when the reader asked for less motion: show the still version. */
	reducedMotion: boolean;
	/** Full URL of a file in the post, e.g. `assetUrl('assets/x.jpg')`. */
	assetUrl: (path: string) => string;
}

type PostScriptModule = {
	default?: (
		context: PostScriptContext,
		// biome-ignore lint/suspicious/noConfusingVoidType: a script may return nothing
	) => (() => void) | void;
};

/**
 * Loads and starts a post's script; returns the function that stops it. Errors
 * are logged and go no further: the article stays readable without its script.
 */
export function runPostScript(
	root: HTMLElement,
	{ src, assetBase }: PostScript,
	lang: Language,
) {
	let stopped = false;
	let cleanup: (() => void) | undefined;
	const report = (error: unknown) =>
		console.error('Post script failed:', error);

	import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src)
		.then((module: PostScriptModule) => {
			if (stopped) return;
			const result = module.default?.({
				root,
				lang,
				reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)')
					.matches,
				assetUrl: (path) => new URL(path, assetBase).toString(),
			});
			if (typeof result === 'function') cleanup = result;
		})
		.catch(report);

	return () => {
		stopped = true;
		try {
			cleanup?.();
		} catch (error) {
			report(error);
		}
	};
}
