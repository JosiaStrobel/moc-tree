import { describe, expect, it } from 'vitest';
import { query_terms } from './search_query';
import { search_texts, strip_frontmatter, text_doc, text_snippet } from './text_search';

describe('strip_frontmatter', () => {
	it('removes the leading block only', () => {
		expect(strip_frontmatter('---\ntitle: A\n---\nText\n---\nmore')).toBe('Text\n---\nmore');
		expect(strip_frontmatter('---\r\ntitle: A\r\n---\r\nText')).toBe('Text');
		expect(strip_frontmatter('Text\n---\nx: 1\n---\n')).toBe('Text\n---\nx: 1\n---\n');
	});
});

describe('text_doc', () => {
	it('puts the body on one line and folds it', () => {
		expect(text_doc('a.md', '---\ntitle: Ä\n---\n# Über\n\nGlaube  und\nWerke\n')).toEqual({
			path: 'a.md',
			text: '# Über Glaube und Werke',
			folded: '# uber glaube und werke',
		});
	});
});

describe('search_texts', () => {
	const docs = [
		text_doc('1.md', 'Der Glaube wächst durch Hören.'),
		text_doc('2.md', 'Werke ohne Glauben sind tot.'),
		text_doc('3.md', 'Nichts davon.'),
	];
	const names: Record<string, string[]> = { '1.md': ['romer 10'], '2.md': ['jakobus'], '3.md': ['glaube'] };
	const find = (query: string, skip: string[] = [], limit = 10) =>
		search_texts(docs, query_terms(query), (path) => names[path] ?? [], new Set(skip), limit);

	it('needs every term, in the text or the names, at least one in the text', () => {
		expect(find('glaube')).toEqual(['1.md', '2.md']);
		expect(find('glaube hören')).toEqual(['1.md']);
		expect(find('glaube römer')).toEqual(['1.md']);
		expect(find('nichts glaube')).toEqual(['3.md']);
		expect(find('jakobus')).toEqual([]);
	});

	it('keeps phrases together across line breaks', () => {
		expect(find('"ohne glauben"')).toEqual(['2.md']);
		expect(search_texts([text_doc('x.md', 'ohne\nGlauben')], ['ohne glauben'], () => [], new Set(), 10)).toEqual(['x.md']);
	});

	it('skips the given paths and respects the limit', () => {
		expect(find('glaube', ['1.md'])).toEqual(['2.md']);
		expect(find('glaube', [], 1)).toEqual(['1.md']);
		expect(find('')).toEqual([]);
	});
});

describe('text_snippet', () => {
	it('marks every term in the original text', () => {
		const snippet = text_snippet('Der Glaube wächst durch Hören.', ['glaube', 'horen']);
		expect(snippet).toEqual({ text: 'Der Glaube wächst durch Hören.', marks: [[4, 10], [24, 29]], cut_start: false, cut_end: false });
	});

	it('cuts long texts at word starts around the first hit', () => {
		const text = `${'wort '.repeat(30)}Gnade ${'mehr '.repeat(40)}`.trim();
		const snippet = text_snippet(text, ['gnade']);
		expect(snippet?.cut_start).toBe(true);
		expect(snippet?.cut_end).toBe(true);
		expect(snippet?.text.startsWith('wort')).toBe(true);
		const [s, e] = snippet?.marks[0] ?? [0, 0];
		expect(snippet?.text.slice(s, e)).toBe('Gnade');
	});

	it('merges overlapping terms and returns null without a hit', () => {
		expect(text_snippet('Glaubensleben', ['glaube', 'glaubens'])?.marks).toEqual([[0, 8]]);
		expect(text_snippet('Nichts', ['glaube'])).toBeNull();
	});
});
