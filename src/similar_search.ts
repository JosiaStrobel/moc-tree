/**
 * Similar notes for a search with few exact hits: a word also counts with another ending
 * ("glaubt" for "glauben"), with one or two letters off ("Thema" for "Themen", typos) or inside a
 * longer word, and a note needs only most of the words;
 * filler words count half (see STOP_WEIGHT). Taken over from journal-prayer (`src/journal/similar_search.ts`),
 * here matched against title and aliases (no Obsidian dependency).
 */
import { fold, query_terms } from './search_query';
import { display_name, type NoteInput } from './structure_index';

/** Share of the counted search words a note must contain. */
export const MIN_SCORE = 0.6;
/** Fewer exact hits than this add similar notes. */
export const SIMILAR_BELOW = 10;
/** Most similar notes shown. */
export const SIMILAR_LIMIT = 50;

/** Weight of a filler word: counts a little in short titles, but never makes a hit alone. */
const STOP_WEIGHT = 0.5;

/** Short German filler words that say little about a note (folded: no umlauts). */
const STOP_WORDS = new Set([
	'als', 'am', 'an', 'auch', 'auf', 'aus', 'bei', 'bis', 'da', 'das', 'dass', 'daß', 'de', 'dem', 'den',
	'der', 'des', 'die', 'du', 'durch', 'ein', 'eine', 'einem', 'einen', 'einer', 'eines', 'er', 'es',
	'fur', 'hat', 'ich', 'ihr', 'im', 'in', 'ist', 'ja', 'mit', 'nach', 'nicht', 'noch', 'nun', 'ob',
	'sie', 'so', 'uber', 'um', 'und', 'uns', 'von', 'vor', 'war', 'was', 'wie', 'wir', 'wird', 'zu', 'zum', 'zur',
]);

/** Endings removed for comparing word stems, longest first. */
const ENDINGS = ['est', 'st', 'et', 'en', 'er', 'es', 'em', 'e', 'n', 's', 't'];
/** A stem keeps at least this many letters. */
const MIN_STEM = 3;
/** Only words this long are also searched inside other words (shorter ones match too much). */
const MIN_INSIDE = 4;
/** Words this long may differ in one letter, words of LONG_WORD letters in two (shorter ones stay strict). */
const ONE_OFF_LENGTH = 5;
const LONG_WORD = 8;

const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

/** One counted search word: as typed (folded), its stem and its weight in the score. */
export interface FuzzyWord {
	word: string;
	stem: string;
	weight: number;
}

/** A note found by similarity, with its share of matching search words. */
export interface SimilarMatch {
	path: string;
	name: string;
	score: number;
}

/** Word without one common German ending (at least MIN_STEM letters remain). */
export function word_stem(word: string): string {
	for (const ending of ENDINGS) {
		if (word.endsWith(ending) && word.length - ending.length >= MIN_STEM) return word.slice(0, -ending.length);
	}
	return word;
}

/** Counted words of a search (phrases split into words), without doubles; empty if only filler words. */
export function fuzzy_words(query: string): FuzzyWord[] {
	const words = new Map<string, FuzzyWord>();
	for (const term of query_terms(query)) {
		for (const word of term.match(WORD_PATTERN) ?? []) {
			if (words.has(word)) continue;
			const stop = STOP_WORDS.has(word);
			words.set(word, { word, stem: stop ? word : word_stem(word), weight: stop ? STOP_WEIGHT : 1 });
		}
	}
	// Filler words alone are no search.
	const all = [...words.values()];
	return all.some((w) => w.weight === 1) ? all : [];
}

/** Letters two words may differ in, by the longer of them. */
function allowed_edits(a: string, b: string): number {
	const length = Math.max(a.length, b.length);
	return length >= LONG_WORD ? 2 : length >= ONE_OFF_LENGTH ? 1 : 0;
}

/** True if `a` turns into `b` with at most `max` letters changed, added or removed (Levenshtein). */
export function within_edits(a: string, b: string, max: number): boolean {
	if (Math.abs(a.length - b.length) > max) return false;
	let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		const current = [i];
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			current.push(Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost));
		}
		// Every later row is at least the minimum of this one.
		if (Math.min(...current) > max) return false;
		previous = current;
	}
	return previous[b.length]! <= max;
}

/** True if two words are the same up to the allowed letters, as typed or as stems. */
function close_words(a: string, b: string): boolean {
	const stem_a = word_stem(a);
	const stem_b = word_stem(b);
	return within_edits(stem_a, stem_b, allowed_edits(stem_a, stem_b)) || within_edits(a, b, allowed_edits(a, b));
}

/**
 * Check whether a (folded) word of the text matches a search word: same stem, nearly the same
 * word, or containing it.
 */
function word_matches(text_word: string, search: FuzzyWord): boolean {
	// Filler words only count as they are.
	if (search.weight < 1) return text_word === search.word;
	if (word_stem(text_word) === search.stem) return true;
	if (close_words(text_word, search.word)) return true;
	if (search.word.length >= MIN_INSIDE && text_word.includes(search.word)) return true;
	return search.stem.length >= MIN_INSIDE && text_word.includes(search.stem);
}

/** Weighted share of the search words found in any of the texts (0 to 1). */
export function similar_score(texts: readonly string[], words: readonly FuzzyWord[]): number {
	const total = words.reduce((sum, w) => sum + w.weight, 0);
	if (total === 0) return 0;
	const text_words = texts.flatMap((text) => fold(text).match(WORD_PATTERN) ?? []);
	const found = words.filter((search) => text_words.some((word) => word_matches(word, search)));
	return found.reduce((sum, w) => sum + w.weight, 0) / total;
}

/**
 * Notes whose title or aliases contain at least MIN_SCORE of the counted search words, except the
 * paths in `skip` (the exact hits); highest share first, then by name; at most `limit`. Trashed
 * notes are skipped, notes outside the managed folders unless `include_outside`.
 */
export function similar_notes(
	notes: Iterable<NoteInput>,
	query: string,
	skip: ReadonlySet<string>,
	limit = SIMILAR_LIMIT,
	include_outside = false,
): SimilarMatch[] {
	const words = fuzzy_words(query);
	if (words.length === 0) return [];
	const hits: SimilarMatch[] = [];
	for (const note of notes) {
		if ((!note.managed && !include_outside) || note.trashed || skip.has(note.path)) continue;
		const name = display_name(note);
		const score = similar_score([name, ...note.aliases], words);
		if (score >= MIN_SCORE) hits.push({ path: note.path, name, score });
	}
	hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name) || a.path.localeCompare(b.path));
	return hits.slice(0, limit);
}
