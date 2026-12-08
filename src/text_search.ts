/**
 * Search in note text (no Obsidian dependency): same syntax as the title search, exact matches
 * only. A note is a text hit if every term occurs in its title, aliases or text and at least one
 * only in the text; snippets show where. Punctuation counts as a word gap (as in bible-annotating),
 * so `"herr mein gott"` finds "Herr, mein Gott".
 */
import { fold, fold_indexed, type FoldedText } from './search_query';

/** Text of one note prepared for searching: body on one line and its word-folded copy. */
export interface TextDoc {
	path: string;
	text: string;
	folded: string;
}

/** Snippet around the first hit, with the ranges of all terms in it. */
export interface TextSnippet {
	text: string;
	marks: [number, number][];
	cut_start: boolean;
	cut_end: boolean;
}

/** Characters shown before the first hit and in total. */
const BEFORE_CHARS = 40;
const SNIPPET_CHARS = 160;

const WORD_CHAR = /[\p{L}\p{N}]/u;
const NON_WORDS = /[^\p{L}\p{N}]+/gu;

/**
 * Fold a text and turn every run of characters other than letters and digits into one space,
 * keeping the map back to the original positions.
 */
export function word_fold(text: string): FoldedText {
	const source = fold_indexed(text);
	let folded = '';
	const start: number[] = [];
	const end: number[] = [];
	let gap = false;
	for (let k = 0; k < source.folded.length; k++) {
		const ch = source.folded[k]!;
		if (WORD_CHAR.test(ch)) {
			if (gap && folded !== '') {
				folded += ' ';
				start.push(source.start[k]!);
				end.push(source.start[k]!);
			}
			gap = false;
			folded += ch;
			start.push(source.start[k]!);
			end.push(source.end[k]!);
		} else gap = true;
	}
	return { folded, start, end };
}

/** A folded text or search term with punctuation as single spaces, for comparing with `word_fold`. */
export function word_term(folded: string): string {
	return folded.replace(NON_WORDS, ' ').trim();
}

/** Search terms for the text search; terms of punctuation only are dropped. */
function word_terms(terms: readonly string[]): string[] {
	return [...new Set(terms.map(word_term).filter((term) => term !== ''))];
}

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;

/** Note text without the frontmatter block. */
export function strip_frontmatter(raw: string): string {
	return raw.replace(FRONTMATTER, '');
}

/** Prepare a note for searching: no frontmatter, whitespace as single spaces (phrases span lines). */
export function text_doc(path: string, raw: string): TextDoc {
	const text = strip_frontmatter(raw).replace(/\s+/g, ' ').trim();
	return { path, text, folded: word_term(fold(text)) };
}

/**
 * Paths of notes found through their text, in the order of `docs`, at most `limit`. `names` gives
 * the folded title and aliases per path; paths in `skip` (title hits, trashed notes) are left out.
 */
export function search_texts(
	docs: Iterable<TextDoc>,
	query_terms: readonly string[],
	names: (path: string) => readonly string[],
	skip: ReadonlySet<string>,
	limit: number,
): string[] {
	const terms = word_terms(query_terms);
	if (terms.length === 0) return [];
	const hits: string[] = [];
	for (const doc of docs) {
		if (hits.length >= limit) break;
		if (skip.has(doc.path)) continue;
		const in_text = terms.filter((term) => doc.folded.includes(term));
		if (in_text.length === 0) continue;
		if (in_text.length < terms.length) {
			const folded_names = names(doc.path).map(word_term);
			const rest = terms.filter((term) => !in_text.includes(term));
			if (!rest.every((term) => folded_names.some((name) => name.includes(term)))) continue;
		}
		hits.push(doc.path);
	}
	return hits;
}

/** Snippet of a prepared text around the earliest term, or null if none occurs. */
export function text_snippet(text: string, query_terms: readonly string[]): TextSnippet | null {
	const terms = word_terms(query_terms);
	const { folded, start, end } = word_fold(text);
	const ranges: [number, number][] = [];
	for (const term of terms) {
		for (let i = folded.indexOf(term); i >= 0; i = folded.indexOf(term, i + term.length)) {
			ranges.push([start[i]!, end[i + term.length - 1]!]);
		}
	}
	if (ranges.length === 0) return null;
	ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
	const first = ranges[0]![0];
	let from = Math.max(0, first - BEFORE_CHARS);
	if (from > 0) {
		// Start at a word start.
		const space = text.indexOf(' ', from);
		from = space >= 0 && space < first ? space + 1 : from;
	}
	let to = Math.min(text.length, from + SNIPPET_CHARS);
	if (to < text.length) {
		const space = text.lastIndexOf(' ', to);
		to = space > first ? space : to;
	}
	const marks: [number, number][] = [];
	for (const [s, e] of ranges) {
		if (s < from || e > to) continue;
		const last = marks[marks.length - 1];
		// Overlapping terms form one mark.
		if (last && s - from <= last[1]) last[1] = Math.max(last[1], e - from);
		else marks.push([s - from, e - from]);
	}
	return { text: text.slice(from, to), marks, cut_start: from > 0, cut_end: to < text.length };
}
