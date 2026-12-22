import { describe, expect, it } from 'vitest';
import { query_terms } from './search_query';
import { NEAR_WORDS, near_start, search_texts, strip_frontmatter, term_positions, text_doc, text_snippet, word_fold } from './text_search';

describe('strip_frontmatter', () => {
	it('removes the leading block only', () => {
		expect(strip_frontmatter('---\ntitle: A\n---\nText\n---\nmore')).toBe('Text\n---\nmore');
		expect(strip_frontmatter('---\r\ntitle: A\r\n---\r\nText')).toBe('Text');
		expect(strip_frontmatter('Text\n---\nx: 1\n---\n')).toBe('Text\n---\nx: 1\n---\n');
	});
});

describe('text_doc', () => {
	it('puts the body on one line and folds it, punctuation as spaces', () => {
		expect(text_doc('a.md', '---\ntitle: Ä\n---\n# Über\n\nGlaube  und\nWerke\n')).toEqual({
			path: 'a.md',
			text: '# Über Glaube und Werke',
			folded: 'uber glaube und werke',
		});
	});
});

describe('word_fold', () => {
	it('turns punctuation runs into one space and maps back to the original', () => {
		const { folded, start, end } = word_fold('„Herr, mein Gott!“ – Ü');
		expect(folded).toBe('herr mein gott u');
		const i = folded.indexOf('mein');
		expect('„Herr, mein Gott!“ – Ü'.slice(start[i], end[i + 3])).toBe('mein');
	});
});

describe('term_positions', () => {
	it('finds long words inside words, short ones only whole', () => {
		expect(term_positions('gottes wort', 'gott')).toEqual([0]);
		expect(term_positions('durch du dudu', 'du')).toEqual([6]);
		expect(term_positions('du', 'du')).toEqual([0]);
		expect(term_positions('seine sei', 'sei')).toEqual([6]);
		expect(term_positions('herr mein gott', 'mein go')).toEqual([5]);
	});
});

describe('near_start', () => {
	it('returns the start of the closest stretch holding every term', () => {
		const folded = 'gott a b c d e f g h i j k l m n o mein gott sei';
		const pos = (term: string) => term_positions(folded, term);
		expect(near_start(folded, [pos('gott'), pos('mein'), pos('sei')])).toBe(folded.indexOf('mein'));
		expect(near_start(folded, [pos('gott')])).toBe(0);
		expect(near_start(folded, [])).toBeNull();
	});

	it('is null if the terms stand too far apart', () => {
		const words = (n: number) => 'x '.repeat(n);
		expect(near_start(`gott ${words(NEAR_WORDS - 1)}mein`, [[0], [5 + 2 * (NEAR_WORDS - 1)]])).toBe(0);
		expect(near_start(`gott ${words(NEAR_WORDS)}mein`, [[0], [5 + 2 * NEAR_WORDS]])).toBeNull();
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

	it('ignores punctuation in phrases and terms', () => {
		const punct = [text_doc('p.md', 'Und er sprach: „Herr, mein Gott!“')];
		const search = (query: string) => search_texts(punct, query_terms(query), () => [], new Set(), 10);
		expect(search('"herr mein gott"')).toEqual(['p.md']);
		expect(search('"sprach herr"')).toEqual(['p.md']);
		expect(search('gott!')).toEqual(['p.md']);
		expect(search('"…"')).toEqual([]);
	});

	it('matches short words only whole', () => {
		const short = [text_doc('d.md', 'Gott wirkt durch seine Gnade.'), text_doc('e.md', 'Gott, sei du mein Schutz.')];
		const search = (query: string) => search_texts(short, query_terms(query), () => [], new Set(), 10);
		expect(search('gott sei du')).toEqual(['e.md']);
		expect(search('gott sein')).toEqual(['d.md']);
	});

	it('prefers notes with the terms close together, else takes spread ones', () => {
		const filler = 'und so weiter '.repeat(10);
		const texts = [
			text_doc('far.md', `Gott ist gut. ${filler} Mein Herz singt.`),
			text_doc('near.md', `Ein Psalm. ${filler} Gott, sei du mein Gott.`),
		];
		const search = (query: string) => search_texts(texts, query_terms(query), () => [], new Set(), 10);
		expect(search('gott sei du mein gott')).toEqual(['near.md']);
		expect(search('gott mein')).toEqual(['near.md']);
		expect(search('gott herz')).toEqual(['far.md']);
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

	it('marks phrases across punctuation', () => {
		const text = 'Und er sprach: Herr, mein Gott!';
		const snippet = text_snippet(text, ['herr mein gott']);
		const [s, e] = snippet?.marks[0] ?? [0, 0];
		expect(snippet?.text.slice(s, e)).toBe('Herr, mein Gott');
	});

	it('starts where the terms stand together and marks short words only whole', () => {
		const text = `Gott ${'wort '.repeat(40)}Gott, sei du mein Gott durch alles.`;
		const snippet = text_snippet(text, ['gott', 'sei', 'du', 'mein']);
		expect(snippet?.cut_start).toBe(true);
		const marked = snippet?.marks.map(([s, e]) => snippet.text.slice(s, e));
		expect(marked).toEqual(['Gott', 'sei', 'du', 'mein', 'Gott']);
	});

	it('merges overlapping terms and returns null without a hit', () => {
		expect(text_snippet('Glaubensleben', ['glaube', 'glaubens'])?.marks).toEqual([[0, 8]]);
		expect(text_snippet('Nichts', ['glaube'])).toBeNull();
	});
});
