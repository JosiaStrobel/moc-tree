/**
 * Search in note text (no Obsidian dependency): same syntax as the title search, exact matches
 * only. A note is a text hit if every term occurs in its title, aliases or text and at least one
 * only in the text; snippets show where. Punctuation counts as a word gap (as in bible-annotating),
 * so `"herr mein gott"` finds "Herr, mein Gott". Short words count only as whole words, and the
 * terms in the text must stand close together; only without such notes do spread ones count.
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

/** Search words of at most this many letters match only whole words (`du` not in `durch`). */
export const SHORT_WORD = 3;
/** Terms in the text count as close if their starts are at most this many words apart. */
export const NEAR_WORDS = 12;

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

/** Start indices of a term in a word-folded text; a short single word only as a whole word. */
export function term_positions(folded: string, term: string): number[] {
	const whole = term.length <= SHORT_WORD && !term.includes(' ');
	const found: number[] = [];
	for (let i = folded.indexOf(term); i >= 0; i = folded.indexOf(term, i + 1)) {
		const after = i + term.length;
		if (whole && ((i > 0 && folded[i - 1] !== ' ') || (after < folded.length && folded[after] !== ' '))) continue;
		found.push(i);
	}
	return found;
}

/**
 * Start of the shortest stretch of a word-folded text holding one position of every term
 * (`positions` per term, each ascending), or null if it spans more than NEAR_WORDS words.
 */
export function near_start(folded: string, positions: readonly (readonly number[])[]): number | null {
	return near_window(folded, positions)?.at ?? null;
}

/** Like `near_start`, also with the start of the last term occurrence in the stretch. */
export function near_window(
	folded: string,
	positions: readonly (readonly number[])[],
): { at: number; last: number } | null {
	if (positions.length === 0) return null;
	const hits = positions
		.flatMap((list, term) => list.map((at) => ({ at, term, word: 0 })))
		.sort((a, b) => a.at - b.at);
	// Word number of each hit: spaces before it.
	let words = 0;
	let scanned = 0;
	for (const hit of hits) {
		for (; scanned < hit.at; scanned++) if (folded[scanned] === ' ') words++;
		hit.word = words;
	}
	// Sliding window over the hits until every term is inside.
	const count = new Array<number>(positions.length).fill(0);
	let covered = 0;
	let left = 0;
	let best: { span: number; at: number; last: number } | null = null;
	for (const hit of hits) {
		const before = count[hit.term]!;
		count[hit.term] = before + 1;
		if (before === 0) covered++;
		while (covered === positions.length) {
			const first = hits[left++]!;
			const span = hit.word - first.word;
			if (best === null || span < best.span) best = { span, at: first.at, last: hit.at };
			const rest = count[first.term]! - 1;
			count[first.term] = rest;
			if (rest === 0) covered--;
		}
	}
	return best !== null && best.span <= NEAR_WORDS ? { at: best.at, last: best.last } : null;
}

/** How a note fits the terms: text terms close together, only spread, or not at all. */
type TextFit = 'near' | 'spread' | null;

/** Fit of one note; terms missing in the text must occur in `names` (folded title and aliases). */
function text_fit(doc: TextDoc, terms: readonly string[], names: () => readonly string[]): TextFit {
	const in_text: number[][] = [];
	const rest: string[] = [];
	for (const term of terms) {
		const positions = term_positions(doc.folded, term);
		if (positions.length > 0) in_text.push(positions);
		else rest.push(term);
	}
	if (in_text.length === 0) return null;
	if (rest.length > 0) {
		const folded_names = names().map(word_term);
		if (!rest.every((term) => folded_names.some((name) => term_positions(name, term).length > 0))) return null;
	}
	return near_start(doc.folded, in_text) !== null ? 'near' : 'spread';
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
 * Paths of notes found through their text, in the order of `docs`, at most `limit`: those with the
 * text terms close together, or, if there are none, those with them anywhere. `names` gives the
 * folded title and aliases per path; paths in `skip` (title hits, trashed notes) are left out.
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
	const near: string[] = [];
	const spread: string[] = [];
	for (const doc of docs) {
		if (near.length >= limit) break;
		if (skip.has(doc.path)) continue;
		const fit = text_fit(doc, terms, () => names(doc.path));
		if (fit === 'near') near.push(doc.path);
		else if (fit === 'spread' && spread.length < limit) spread.push(doc.path);
	}
	return near.length > 0 ? near : spread;
}

/** Ranges of all term occurrences in a prepared text (sorted) and the stretch to show. */
interface TextHits {
	ranges: [number, number][];
	/** Range from the first to the last term where they stand close, else the earliest term. */
	span: [number, number];
}

/** Where the terms occur in a prepared text, or null if none does. */
function text_hits(text: string, query_terms: readonly string[]): TextHits | null {
	const terms = word_terms(query_terms);
	const { folded, start, end } = word_fold(text);
	const ranges: [number, number][] = [];
	const in_text: number[][] = [];
	for (const term of terms) {
		const positions = term_positions(folded, term);
		if (positions.length > 0) in_text.push(positions);
		for (const i of positions) ranges.push([start[i]!, end[i + term.length - 1]!]);
	}
	if (ranges.length === 0) return null;
	ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
	const near = near_window(folded, in_text);
	if (near === null) return { ranges, span: ranges[0]! };
	const from = start[near.at]!;
	const last = start[near.last]!;
	let to = from;
	for (const [s, e] of ranges) if (s >= from && s <= last) to = Math.max(to, e);
	return { ranges, span: [from, to] };
}

/** Range of the hit to jump to in a prepared text (see `TextHits.span`), or null. */
export function text_hit_span(text: string, query_terms: readonly string[]): [number, number] | null {
	return text_hits(text, query_terms)?.span ?? null;
}

/** Snippet of a prepared text where the terms stand close together (else the earliest), or null. */
export function text_snippet(text: string, query_terms: readonly string[]): TextSnippet | null {
	const hits = text_hits(text, query_terms);
	if (!hits) return null;
	const first = hits.span[0];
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
	for (const [s, e] of hits.ranges) {
		if (s < from || e > to) continue;
		const last = marks[marks.length - 1];
		// Overlapping terms form one mark.
		if (last && s - from <= last[1]) last[1] = Math.max(last[1], e - from);
		else marks.push([s - from, e - from]);
	}
	return { text: text.slice(from, to), marks, cut_start: from > 0, cut_end: to < text.length };
}
