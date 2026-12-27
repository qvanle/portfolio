import { getPostIds, getPostScript } from '../../data/posts';

// Each post's optional script.js, copied into the static export so the browser
// loads it from this site: the content bucket sends no CORS headers, and a
// module import from another origin needs them.
export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
	const ids = await getPostIds();
	const scripts = await Promise.all(ids.map(getPostScript));
	const files = ids
		.filter((_, i) => scripts[i])
		.map((id) => ({ file: `${id}.js` }));
	// A static export fails outright on an empty list; nothing links to this one.
	return files.length > 0 ? files : [{ file: '_.js' }];
}

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ file: string }> },
) {
	const id = (await params).file.replace(/\.js$/, '');
	const script = id === '_' ? '' : await getPostScript(id);
	return new Response(script ?? '', {
		headers: { 'content-type': 'text/javascript; charset=utf-8' },
	});
}
