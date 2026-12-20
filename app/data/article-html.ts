export interface TocEntry {
	id: string;
	text: string;
	level: 2 | 3;
}

const HEADING_RE = /<(h[23])\b([^>]*)>([\s\S]*?)<\/\1>/gi;
const ID_RE = /\sid\s*=\s*"([^"]*)"/i;

export function decodeEntities(text: string): string {
	return text
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&amp;/g, '&');
}

export function htmlToText(html: string): string {
	return decodeEntities(html.replace(/<[^>]*>/g, ' '))
		.replace(/\s+/g, ' ')
		.trim();
}

export function slugifyHeading(text: string): string {
	const slug = text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/đ/g, 'd')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'section';
}

/** Gives every h2/h3 without an id a unique slug id. Existing ids are kept. */
export function addHeadingIds(html: string): string {
	const used = new Set<string>();
	for (const match of html.matchAll(HEADING_RE)) {
		const existing = ID_RE.exec(match[2]);
		if (existing?.[1]) used.add(existing[1]);
	}
	return html.replace(HEADING_RE, (full, tag, attrs, inner) => {
		if (ID_RE.exec(attrs)?.[1]) return full;
		const base = slugifyHeading(htmlToText(inner));
		let id = base;
		for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
		used.add(id);
		return `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
	});
}

function normalizeTitle(text: string): string {
	return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Removes a leading h1 (optionally inside an article wrapper) equal to the title. */
export function removeDuplicateTitle(html: string, title: string): string {
	const match = /^(\s*<article\b[^>]*>)?\s*<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(
		html,
	);
	if (!match) return html;
	if (normalizeTitle(htmlToText(match[2])) !== normalizeTitle(title)) {
		return html;
	}
	return `${match[1] ?? ''}${html.slice(match[0].length)}`;
}

export function collectToc(html: string): TocEntry[] {
	const toc: TocEntry[] = [];
	for (const match of html.matchAll(HEADING_RE)) {
		const id = ID_RE.exec(match[2])?.[1];
		if (!id) continue;
		toc.push({
			id,
			text: htmlToText(match[3]),
			level: match[1].toLowerCase() === 'h2' ? 2 : 3,
		});
	}
	return toc;
}

export function readingMinutes(html: string): number {
	const text = htmlToText(html);
	const words = text ? text.split(/\s+/).length : 0;
	return Math.max(1, Math.ceil(words / 220));
}
