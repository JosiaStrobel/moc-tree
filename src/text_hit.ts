/**
 * Position of a text search hit in the note file (no Obsidian dependency): the search works on
 * the prepared text of `text_doc` (no frontmatter, whitespace as single spaces), the editor on
 * the raw file, so hit offsets are mapped back to lines and columns.
 */
import { strip_frontmatter, text_hit_span } from './text_search';

/** Line and column in the raw file, both from 0 (as `EditorPosition`). */
export interface LinePos {
	line: number;
	ch: number;
}

/** Prepared text as `text_doc` builds it, with the raw offset of each of its characters. */
export function body_text_indexed(raw: string): { text: string; raw_at: number[] } {
	const body_start = raw.length - strip_frontmatter(raw).length;
	let text = '';
	const raw_at: number[] = [];
	let gap = -1;
	for (let k = body_start; k < raw.length; k++) {
		const ch = raw[k]!;
		if (/\s/.test(ch)) {
			if (gap < 0) gap = k;
			continue;
		}
		// A whitespace run becomes one space, except at the start (trimmed).
		if (gap >= 0 && text !== '') {
			text += ' ';
			raw_at.push(gap);
		}
		gap = -1;
		text += ch;
		raw_at.push(k);
	}
	return { text, raw_at };
}

/** Line and column of a raw offset. */
export function line_pos(raw: string, offset: number): LinePos {
	let line = 0;
	let line_start = 0;
	for (let i = raw.indexOf('\n'); i >= 0 && i < offset; i = raw.indexOf('\n', i + 1)) {
		line++;
		line_start = i + 1;
	}
	return { line, ch: offset - line_start };
}

/** Range of the hit to jump to in the raw note file, or null if the terms are not in its text. */
export function text_hit_position(raw: string, query_terms: readonly string[]): { from: LinePos; to: LinePos } | null {
	const { text, raw_at } = body_text_indexed(raw);
	const span = text_hit_span(text, query_terms);
	if (!span || span[1] <= span[0]) return null;
	return { from: line_pos(raw, raw_at[span[0]]!), to: line_pos(raw, raw_at[span[1] - 1]! + 1) };
}
