/** Locate notes in the tree and compute what a search shows (no Obsidian dependency). */
import { search_notes } from './note_search';
import { fold, query_terms } from './search_query';
import { ancestors_of, scope_area, scoped_ancestors, type ScopeArea, type SearchScope } from './search_scope';
import { SIMILAR_BELOW, SIMILAR_LIMIT, similar_notes } from './similar_search';
import { display_name, is_trashed, type StructureIndex } from './structure_index';
import { search_texts, type TextDoc } from './text_search';

/** Upper bound of positions returned for one note. */
export const MAX_POSITIONS = 50;

/**
 * All tree positions of a note as ancestor chains from a root (the note itself excluded),
 * shortest first. A root gives one empty chain; orphans, trashed and unreachable notes give none.
 */
export function find_positions(index: StructureIndex, path: string, limit = MAX_POSITIONS): string[][] {
	const found: string[][] = [];
	const visit = (chain: string[], folder: string) => {
		if (found.length >= limit) return;
		const next = [...chain, folder];
		for (const child of index.children.get(folder) ?? []) {
			if (child.path === null || next.includes(child.path) || is_trashed(index, child.path)) continue;
			if (child.path === path) found.push(next);
			if (index.children.has(child.path)) visit(next, child.path);
		}
	};
	for (const root of index.roots) {
		if (root === path) found.push([]);
		else visit([], root);
	}
	return found.sort((a, b) => a.length - b.length).slice(0, limit);
}

/** All folders above the given notes (transitively), the notes themselves excluded unless above another. */
export function match_ancestors(index: StructureIndex, matches: ReadonlySet<string>): Set<string> {
	return ancestors_of(index, matches);
}

/** Active search: matching notes, text hits, similar notes and the folders leading to them. */
export interface SearchFilter {
	/** Folded search terms, for snippets. */
	terms: readonly string[];
	matches: ReadonlySet<string>;
	/** Notes found through their text (not by title or aliases alone). */
	text: ReadonlySet<string>;
	/** Similar notes, only added when there are few exact hits. */
	similar: ReadonlySet<string>;
	ancestors: ReadonlySet<string>;
	/** Folder the search is limited to, or null for everywhere. */
	scope: SearchScope | null;
	/** What the scope admits; null without a scope. */
	area: ScopeArea | null;
}

/** Paths whose text the text search reads: every note of the index that is not in the trash (no attachments). */
export function text_search_paths(index: StructureIndex): string[] {
	return [...index.notes.values()].flatMap((note) => (note.attachment || note.trashed ? [] : [note.path]));
}

/**
 * Search filter for a query; null for an empty query. `text_docs` gives the prepared note texts
 * when the text search is on. Title hits come first, then text hits; similar notes only when
 * both together are few. With a `scope` only notes inside it count, and the tree opens only the
 * folders inside it plus the way down to it.
 */
export function build_search_filter(
	index: StructureIndex,
	query: string,
	max_hits: number,
	text_docs: ((paths: readonly string[]) => Iterable<TextDoc>) | null = null,
	scope: SearchScope | null = null,
): SearchFilter | null {
	const terms = query_terms(query);
	if (terms.length === 0) return null;
	const area = scope ? scope_area(index, scope) : null;
	const notes = area ? [...index.notes.values()].filter((note) => area.contains(note.path)) : [...index.notes.values()];
	const matches = new Set(search_notes(notes, query, max_hits, true).map((hit) => hit.path));
	const names = (path: string) => {
		const note = index.notes.get(path);
		return note ? [fold(display_name(note)), ...note.aliases.map(fold)] : [];
	};
	const text = new Set(
		text_docs ? search_texts(text_docs(text_search_paths(index).filter((path) => area?.contains(path) ?? true)), terms, names, matches, max_hits) : [],
	);
	const exact = new Set([...matches, ...text]);
	const similar = new Set(
		exact.size < SIMILAR_BELOW ? similar_notes(notes, query, exact, SIMILAR_LIMIT, true).map((hit) => hit.path) : [],
	);
	const ancestors = scoped_ancestors(index, new Set([...exact, ...similar]), area);
	return { terms, matches, text, similar, ancestors, scope, area };
}

/** True if a note is a hit of the search: by title, by text or similar. */
export function is_hit(filter: SearchFilter, path: string): boolean {
	return filter.matches.has(path) || filter.text.has(path) || filter.similar.has(path);
}

/** Filter extended by embeds with search hits inside: they open, and so do the folders above them. */
export function with_embed_hits(index: StructureIndex, filter: SearchFilter, embeds: Iterable<string>): SearchFilter {
	const paths = new Set(embeds);
	if (paths.size === 0) return filter;
	return { ...filter, ancestors: new Set([...filter.ancestors, ...paths, ...scoped_ancestors(index, paths, filter.area)]) };
}
