import { describe, expect, it } from 'vitest';
import { build_structure_index, type NoteInput } from './structure_index';
import { text_doc } from './text_search';
import { build_search_filter, find_positions, match_ancestors, with_embed_hits } from './tree_find';

/** Managed note input; `kids` makes it a folder. */
function note(path: string, kids?: string[]): NoteInput {
	return {
		path,
		basename: path,
		title: path,
		aliases: [],
		managed: true,
		trashed: false,
		has_body: false,
		children: kids?.map((kid) => ({ link: kid, path: kid })) ?? null,
	};
}

const index = build_structure_index([
	note('p', ['o', 'x']),
	note('o', ['l', 'o']),
	note('l', ['x']),
	note('m', ['x']),
	note('x'),
	note('w'),
]);

describe('find_positions', () => {
	it('finds every position, shortest first, without following cycles', () => {
		expect(find_positions(index, 'x')).toEqual([['m'], ['p'], ['p', 'o', 'l']]);
		expect(find_positions(index, 'l')).toEqual([['p', 'o']]);
	});

	it('gives an empty chain for roots and nothing for orphans', () => {
		expect(find_positions(index, 'p')).toEqual([[]]);
		expect(find_positions(index, 'w')).toEqual([]);
	});

	it('respects the limit', () => {
		expect(find_positions(index, 'x', 1)).toHaveLength(1);
	});
});

describe('match_ancestors', () => {
	it('collects all folders above the matches', () => {
		expect([...match_ancestors(index, new Set(['l']))].sort()).toEqual(['o', 'p']);
		expect([...match_ancestors(index, new Set(['w']))]).toEqual([]);
	});
});

describe('build_search_filter', () => {
	const words = build_structure_index([
		note('Glaube', ['Glauben und Werke']),
		note('Glauben und Werke'),
		note('Werkzeuge'),
		...Array.from({ length: 10 }, (_, i) => note(`Werk ${i}`)),
	]);

	it('is null for an empty query', () => {
		expect(build_search_filter(words, ' "" ', 500)).toBeNull();
	});

	it('adds similar notes and their folders when there are few exact hits', () => {
		const filter = build_search_filter(words, 'glaubt', 500);
		expect([...(filter?.matches ?? [])]).toEqual([]);
		expect([...(filter?.similar ?? [])].sort()).toEqual(['Glaube', 'Glauben und Werke']);
		expect([...(filter?.ancestors ?? [])]).toEqual(['Glaube']);
	});

	it('adds no similar notes with enough exact hits', () => {
		const filter = build_search_filter(words, 'werk', 500);
		expect(filter?.matches.size).toBe(12);
		expect(filter?.similar.size).toBe(0);
	});
});

describe('build_search_filter with text', () => {
	const notes = build_structure_index([note('Römer', ['Gnade']), note('Gnade'), note('Glaube'), note('Werke')]);
	const docs: Record<string, string> = { Werke: 'Aus Gnade allein', Glaube: 'Glaube kommt aus dem Hören', Römer: 'Brief' };
	const text_docs = (paths: readonly string[]) => paths.map((path) => text_doc(path, docs[path] ?? ''));

	it('adds text hits that are no title hits, with their folders', () => {
		const filter = build_search_filter(notes, 'gnade', 500, text_docs);
		expect([...(filter?.matches ?? [])]).toEqual(['Gnade']);
		expect([...(filter?.text ?? [])]).toEqual(['Werke']);
		expect(filter?.terms).toEqual(['gnade']);
	});

	it('combines words from title and text', () => {
		const filter = build_search_filter(notes, 'glaube hören', 500, text_docs);
		expect([...(filter?.text ?? [])]).toEqual(['Glaube']);
	});

	it('finds no text hits without the text search', () => {
		expect(build_search_filter(notes, 'allein', 500)?.text.size).toBe(0);
	});
});

describe('build_search_filter with a scope', () => {
	// Gnade is filed both below Römer and below Psalmen.
	const notes = build_structure_index([
		note('Bibel', ['Römer', 'Psalmen']),
		note('Römer', ['Gnade', 'Glaube']),
		note('Psalmen', ['Gnade', 'Gnadenstuhl']),
		note('Gnade'),
		note('Glaube'),
		note('Gnadenstuhl'),
	]);
	const docs: Record<string, string> = { Glaube: 'Aus Gnade', Gnadenstuhl: 'Gnade' };
	const text_docs = (paths: readonly string[]) => paths.map((path) => text_doc(path, docs[path] ?? ''));

	it('counts only notes in the branch and opens only folders inside it', () => {
		const filter = build_search_filter(notes, 'gnade', 500, text_docs, { kind: 'moc', path: 'Römer' });
		expect([...(filter?.matches ?? [])]).toEqual(['Gnade']);
		expect([...(filter?.text ?? [])]).toEqual(['Glaube']);
		expect([...(filter?.ancestors ?? [])].sort()).toEqual(['Bibel', 'Römer']);
		expect(filter?.scope).toEqual({ kind: 'moc', path: 'Römer' });
	});

	it('searches everywhere without a scope', () => {
		const filter = build_search_filter(notes, 'gnade', 500, text_docs);
		expect([...(filter?.matches ?? [])].sort()).toEqual(['Gnade', 'Gnadenstuhl']);
		expect([...(filter?.ancestors ?? [])].sort()).toEqual(['Bibel', 'Psalmen', 'Römer']);
	});
});

describe('with_embed_hits', () => {
	it('opens embeds with hits inside and the folders above them', () => {
		const filter = build_search_filter(index, 'w', 10);
		if (!filter) throw new Error('filter expected');
		expect(with_embed_hits(index, filter, [])).toBe(filter);
		expect([...with_embed_hits(index, filter, ['l']).ancestors].sort()).toEqual(['l', 'o', 'p']);
	});
});
