import { describe, expect, it } from 'vitest';
import { fuzzy_words, similar_notes, similar_score, within_edits, word_stem } from './similar_search';
import type { NoteInput } from './structure_index';

/** Build a managed note input. */
function note(path: string, title: string, aliases: string[] = [], trashed = false): NoteInput {
	return { path, basename: path.replace(/\.md$/, ''), title, aliases, managed: true, children: null, trashed, has_body: false };
}

describe('word_stem', () => {
	it('drops one common ending but keeps three letters', () => {
		expect(word_stem('glauben')).toBe('glaub');
		expect(word_stem('glaubt')).toBe('glaub');
		expect(word_stem('tee')).toBe('tee');
	});
});

describe('fuzzy_words', () => {
	it('splits phrases, weights filler words half and drops doubles', () => {
		expect(fuzzy_words('"Glaube und Werke" glaube').map((w) => [w.word, w.weight])).toEqual([
			['glaube', 1],
			['und', 0.5],
			['werke', 1],
		]);
		expect(fuzzy_words('und die')).toEqual([]);
	});
});

describe('similar_score', () => {
	it('counts words with another ending or inside longer words', () => {
		const words = fuzzy_words('glaubt werk');
		expect(similar_score(['Glauben und Werke'], words)).toBe(1);
		expect(similar_score(['Glaubensbekenntnis'], words)).toBe(0.5);
		expect(similar_score(['Optik'], words)).toBe(0);
	});

	it('searches every text, case and accents ignored', () => {
		expect(similar_score(['Optik', 'Ähnliche Bilder'], fuzzy_words('ahnlich optik'))).toBe(1);
	});
});

describe('within_edits', () => {
	it('counts changed, added and removed letters', () => {
		expect(within_edits('thema', 'them', 1)).toBe(true);
		expect(within_edits('bibl', 'bibel', 1)).toBe(true);
		expect(within_edits('haus', 'maus', 0)).toBe(false);
		expect(within_edits('rechtfertiung', 'rechtfertigung', 2)).toBe(true);
		expect(within_edits('abcdef', 'uvwxyz', 2)).toBe(false);
	});
});

describe('similar_score with letters off', () => {
	it('accepts irregular forms and typos in longer words', () => {
		expect(similar_score(['Bibel Themen'], fuzzy_words('bibel thema'))).toBe(1);
		expect(similar_score(['Bibel Themen'], fuzzy_words('bibl themen'))).toBe(1);
		expect(similar_score(['Psalmen'], fuzzy_words('psalm'))).toBe(1);
		expect(similar_score(['Rechtfertigung'], fuzzy_words('rechtfertiung'))).toBe(1);
	});

	it('lets filler words count half, only as they are', () => {
		const words = fuzzy_words('Ein Testfall für alle');
		expect(similar_score(['Ein Testfall für dich'], words)).toBeCloseTo(2 / 3);
		expect(similar_score(['Ein Gebet für Israel'], words)).toBeCloseTo(1 / 3);
		expect(similar_score(['Meine Einheit'], fuzzy_words('ein gebet'))).toBe(0);
	});

	it('keeps short words strict', () => {
		expect(similar_score(['Maus'], fuzzy_words('haus'))).toBe(0);
		expect(similar_score(['Gebet'], fuzzy_words('geld'))).toBe(0);
	});
});

describe('similar_notes', () => {
	const notes = [
		note('1.md', 'Glauben und Werke'),
		note('2.md', 'Rechtfertigung', ['Glaube allein']),
		note('3.md', 'Werkzeuge'),
		note('4.md', 'Optik'),
		note('5.md', 'Glaube alt', [], true),
	];

	it('finds notes with most of the words, best share first', () => {
		expect(similar_notes(notes, 'glaubt werke', new Set()).map((hit) => [hit.path, hit.score])).toEqual([
			['1.md', 1],
		]);
		expect(similar_notes(notes, 'glaubt', new Set()).map((hit) => hit.path)).toEqual(['1.md', '2.md']);
	});

	it('skips exact hits and trashed notes, and respects the limit', () => {
		expect(similar_notes(notes, 'glaubt', new Set(['1.md'])).map((hit) => hit.path)).toEqual(['2.md']);
		expect(similar_notes(notes, 'glaubt', new Set(), 1)).toHaveLength(1);
	});

	it('includes notes outside the managed folders only on request', () => {
		const outside = { ...note('o.md', 'Bibel Themen'), managed: false };
		expect(similar_notes([outside], 'bibel themen gebet', new Set())).toEqual([]);
		expect(similar_notes([outside], 'bibel thema gebet', new Set(), 50, true).map((hit) => hit.path)).toEqual(['o.md']);
	});

	it('returns nothing for filler words only', () => {
		expect(similar_notes(notes, 'und', new Set())).toEqual([]);
	});
});
