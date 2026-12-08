import { describe, expect, it } from 'vitest';
import { search_notes } from './note_search';
import type { NoteInput } from './structure_index';

/** Build a managed note input. */
function note(path: string, title: string | null, aliases: string[] = [], managed = true, trashed = false): NoteInput {
	return { path, basename: path.replace(/\.md$/, ''), title, aliases, managed, children: null, trashed, has_body: false };
}

const NOTES = [
	note('1.md', 'Optik', ['Optik', 'Linsen']),
	note('2.md', 'Brechung an Linsen', ['Brechung an Linsen']),
	note('3.md', 'Linsen', ['Linsen', 'Lenses']),
	note('4.md', 'Ähnlichkeit'),
	note('5.md', null),
	note('x.md', 'Linsen extern', [], false),
];

describe('search_notes', () => {
	it('ranks title prefix, title contains, then aliases', () => {
		expect(search_notes(NOTES, 'lin', 10).map((hit) => [hit.name, hit.alias])).toEqual([
			['Linsen', null],
			['Brechung an Linsen', null],
			['Optik', 'Linsen'],
		]);
	});

	it('matches aliases and ignores case and accents', () => {
		expect(search_notes(NOTES, 'LENS', 10).map((hit) => hit.path)).toEqual(['3.md']);
		expect(search_notes(NOTES, 'ahnl', 10).map((hit) => hit.path)).toEqual(['4.md']);
	});

	it('lists all managed notes for an empty query, using the file name without title', () => {
		const hits = search_notes(NOTES, '', 3);
		expect(hits.map((hit) => hit.name)).toEqual(['5', 'Ähnlichkeit', 'Brechung an Linsen']);
	});

	it('matches words in any order, also spread over title and aliases', () => {
		expect(search_notes(NOTES, 'linsen brechung', 10).map((hit) => hit.path)).toEqual(['2.md']);
		expect(search_notes(NOTES, 'optik linsen', 10).map((hit) => [hit.path, hit.alias])).toEqual([['1.md', 'Linsen']]);
		expect(search_notes(NOTES, 'optik spiegel', 10)).toEqual([]);
	});

	it('keeps quoted phrases together', () => {
		expect(search_notes(NOTES, '"brechung an"', 10).map((hit) => hit.path)).toEqual(['2.md']);
		expect(search_notes(NOTES, '"an brechung"', 10)).toEqual([]);
	});

	it('ranks word starts before matches inside words', () => {
		const notes = [note('a.md', 'Sammellinse'), note('b.md', 'Konvexe Linse'), note('c.md', 'Linse')];
		expect(search_notes(notes, 'linse', 10).map((hit) => hit.path)).toEqual(['c.md', 'b.md', 'a.md']);
	});

	it('ranks a title match before an alias match before a spread match', () => {
		const notes = [
			note('a.md', 'Optik', ['Licht Linse']),
			note('b.md', 'Licht', ['Linse']),
			note('c.md', 'Linse und Licht'),
		];
		expect(search_notes(notes, 'licht linse', 10).map((hit) => [hit.path, hit.alias])).toEqual([
			['c.md', null],
			['a.md', 'Licht Linse'],
			['b.md', 'Linse'],
		]);
	});

	it('includes notes outside the managed folders only on request', () => {
		expect(search_notes(NOTES, 'extern', 10)).toEqual([]);
		expect(search_notes(NOTES, 'extern', 10, true).map((hit) => hit.path)).toEqual(['x.md']);
	});

	it('skips trashed notes', () => {
		expect(search_notes([note('t.md', 'Optik alt', [], true, true)], 'optik', 10)).toEqual([]);
	});
});
