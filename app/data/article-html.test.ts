import { describe, expect, it } from 'vitest';
import {
	addHeadingIds,
	collectToc,
	readingMinutes,
	removeDuplicateTitle,
	slugifyHeading,
} from './article-html';

describe('slugifyHeading', () => {
	it('strips diacritics, maps đ and trims dashes', () => {
		expect(slugifyHeading('Đường đi: Tự động hóa!')).toBe(
			'duong-di-tu-dong-hoa',
		);
		expect(slugifyHeading('???')).toBe('section');
	});
});

describe('addHeadingIds', () => {
	it('adds ids, dedupes and keeps existing ids', () => {
		const out = addHeadingIds(
			'<h2>Intro</h2><h2 id="intro">Keep</h2><h2>Intro</h2><h3>A &amp; <em>B</em></h3>',
		);
		expect(out).toContain('<h2 id="intro-2">Intro</h2>');
		expect(out).toContain('<h2 id="intro">Keep</h2>');
		expect(out).toContain('<h2 id="intro-3">Intro</h2>');
		expect(out).toContain('<h3 id="a-b">');
	});
});

describe('removeDuplicateTitle', () => {
	it('removes a matching leading h1, also inside article', () => {
		expect(removeDuplicateTitle('\n<h1>My  Post</h1><p>x</p>', 'my post')).toBe(
			'<p>x</p>',
		);
		expect(
			removeDuplicateTitle(
				'<article class="a">\n<h1>T</h1><p>x</p></article>',
				'T',
			),
		).toBe('<article class="a"><p>x</p></article>');
	});
	it('keeps a different or non-leading h1', () => {
		const other = '<h1>Other</h1><p>x</p>';
		expect(removeDuplicateTitle(other, 'T')).toBe(other);
		const late = '<p>x</p><h1>T</h1>';
		expect(removeDuplicateTitle(late, 'T')).toBe(late);
	});
});

describe('collectToc', () => {
	it('lists h2/h3 in order', () => {
		expect(
			collectToc('<h2 id="a">One</h2><p>x</p><h3 id="b">Two &lt;3</h3>'),
		).toEqual([
			{ id: 'a', text: 'One', level: 2 },
			{ id: 'b', text: 'Two <3', level: 3 },
		]);
	});
});

describe('readingMinutes', () => {
	it('is at least 1 and rounds up per 220 words', () => {
		expect(readingMinutes('<p></p>')).toBe(1);
		expect(readingMinutes(`<p>${'w '.repeat(221)}</p>`)).toBe(2);
		expect(readingMinutes(`<p>${'w '.repeat(220)}</p>`)).toBe(1);
	});
});
