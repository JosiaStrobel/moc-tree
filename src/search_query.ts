/**
 * Search syntax shared by the sidebar, the folder section and `@@` (no Obsidian dependency):
 * words match as parts of words in any order, "quoted phrases" as one piece; case and accents are
 * ignored. Taken over from journal-prayer (`fold.ts`, `query_terms`).
 */

/** Lower case without diacritics, for searching (`Müller` → `muller`). */
export function fold(text: string): string {
	return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Folded text with the range in the original text for each folded character. */
export interface FoldedText {
	folded: string;
	/** `start[k]`/`end[k]`: range of the original character that folded character `k` came from. */
	start: number[];
	end: number[];
}

/** Fold `text` character by character, keeping a map back to the original positions. */
export function fold_indexed(text: string): FoldedText {
	let folded = '';
	const start: number[] = [];
	const end: number[] = [];
	let offset = 0;
	for (const ch of text) {
		const piece = fold(ch);
		// A character that folds to nothing (combining mark) belongs to the one before.
		if (piece === '' && end.length > 0) end[end.length - 1] = offset + ch.length;
		for (let k = 0; k < piece.length; k++) {
			start.push(offset);
			end.push(offset + ch.length);
		}
		folded += piece;
		offset += ch.length;
	}
	return { folded, start, end };
}

/**
 * Folded search terms: words, and quoted phrases (closing quote optional, so typing does not
 * jump around) with single spaces between their words. Duplicates are dropped.
 */
export function query_terms(query: string): string[] {
	const terms: string[] = [];
	for (const match of query.matchAll(/["„“”]([^"„“”]*)["„“”]?|(\S+)/g)) {
		const term = fold(match[1] ?? match[2] ?? '').trim().replace(/\s+/g, ' ');
		if (term !== '' && !terms.includes(term)) terms.push(term);
	}
	return terms;
}

/** Where a term was found: at the start of the text, at a word start, or inside a word. */
export const TermRank = { TEXT_START: 0, WORD_START: 1, INSIDE: 2 } as const;
export type TermRank = (typeof TermRank)[keyof typeof TermRank];

const WORD_CHAR = /[\p{L}\p{N}]/u;

/** Best place of a term in a folded text, or null if it does not occur. */
export function term_rank(folded: string, term: string): TermRank | null {
	let best: TermRank | null = null;
	for (let index = folded.indexOf(term); index >= 0; index = folded.indexOf(term, index + 1)) {
		if (index === 0) return TermRank.TEXT_START;
		// A term starting with a sign ("(1)") has no word inside to be part of.
		const at_word_start = !WORD_CHAR.test(folded[index - 1] ?? '') || !WORD_CHAR.test(term[0] ?? '');
		if (at_word_start) best = TermRank.WORD_START;
		else best ??= TermRank.INSIDE;
	}
	return best;
}

/**
 * Rank of a folded text containing every term, or null if one is missing: 0 if it starts with the
 * first term and all others begin words, 1 if all begin words, 2 otherwise.
 */
export function text_rank(folded: string, terms: readonly string[]): TermRank | null {
	let worst: TermRank = TermRank.WORD_START;
	let first: TermRank | null = null;
	for (const term of terms) {
		const rank = term_rank(folded, term);
		if (rank === null) return null;
		first ??= rank;
		if (rank === TermRank.INSIDE) worst = TermRank.INSIDE;
	}
	return first === TermRank.TEXT_START && worst === TermRank.WORD_START ? TermRank.TEXT_START : worst;
}

/** True if every term occurs in the text. */
export function matches_all(text: string, terms: readonly string[]): boolean {
	const folded = fold(text);
	return terms.every((term) => folded.includes(term));
}
