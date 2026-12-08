/** Find managed notes by title and aliases, for the sidebar and link suggestions (no Obsidian dependency). */
import { fold, query_terms, text_rank } from './search_query';
import { display_name, type NoteInput } from './structure_index';

/** One search hit; `alias` is set if the match came (also) from an alias. */
export interface NoteMatch {
	path: string;
	name: string;
	alias: string | null;
}

/** Score offset of a match in one alias, after all title matches. */
const ALIAS_SCORE = 3;
/** Score of terms spread over the title and aliases, after everything else. */
const SPREAD_SCORE = 6;

/** Best match of a note for the terms, or null; lower scores rank first. */
function score_note(name: string, aliases: readonly string[], terms: readonly string[]): { score: number; alias: string | null } | null {
	const title_rank = text_rank(fold(name), terms);
	if (title_rank !== null) return { score: title_rank, alias: null };
	const folded_aliases = aliases.map(fold);
	let best: { score: number; alias: string } | null = null;
	folded_aliases.forEach((folded, i) => {
		const rank = text_rank(folded, terms);
		if (rank !== null && (best === null || ALIAS_SCORE + rank < best.score)) best = { score: ALIAS_SCORE + rank, alias: aliases[i]! };
	});
	if (best) return best;
	// Every term must still occur somewhere; show the alias holding most of those missing in the title.
	const folded_name = fold(name);
	const missing = terms.filter((term) => !folded_name.includes(term));
	if (!missing.every((term) => folded_aliases.some((text) => text.includes(term)))) return null;
	let shown: string | null = null;
	let most = 0;
	folded_aliases.forEach((folded, i) => {
		const count = missing.filter((term) => folded.includes(term)).length;
		if (count > most) [shown, most] = [aliases[i]!, count];
	});
	return { score: SPREAD_SCORE, alias: shown };
}

/**
 * Notes matching the query (see `search_query.ts`), best first: whole title, then one alias, then
 * terms spread over both; within each, title start before word start before inside a word; ties
 * sorted by name. Empty query lists all notes; trashed notes are skipped, notes outside the
 * managed folders unless `include_outside` (the sidebar shows those it reaches via structure lists).
 */
export function search_notes(notes: Iterable<NoteInput>, query: string, limit: number, include_outside = false): NoteMatch[] {
	const terms = query_terms(query);
	const hits: { match: NoteMatch; score: number }[] = [];
	for (const note of notes) {
		if ((!note.managed && !include_outside) || note.trashed) continue;
		const name = display_name(note);
		const found = score_note(name, note.aliases, terms);
		if (found) hits.push({ match: { path: note.path, name, alias: found.alias }, score: found.score });
	}
	return hits
		.sort((a, b) => a.score - b.score || a.match.name.localeCompare(b.match.name) || a.match.path.localeCompare(b.match.path))
		.slice(0, limit)
		.map((hit) => hit.match);
}
