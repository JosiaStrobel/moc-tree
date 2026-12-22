import { describe, expect, it } from 'vitest';
import { query_terms } from './search_query';
import { body_text_indexed, line_pos, text_hit_position } from './text_hit';
import { text_doc, text_hit_span } from './text_search';

describe('body_text_indexed', () => {
	it('builds the same text as text_doc and maps back to the raw file', () => {
		const raw = '---\ntitle: A\n---\n\n  # Über\r\n\r\nGlaube \t und\nWerke  \n';
		const { text, raw_at } = body_text_indexed(raw);
		expect(text).toBe(text_doc('a.md', raw).text);
		for (let i = 0; i < text.length; i++) {
			const ch = text[i]!;
			if (ch === ' ') expect(raw[raw_at[i]!]).toMatch(/\s/);
			else expect(raw[raw_at[i]!]).toBe(ch);
		}
	});
});

describe('line_pos', () => {
	it('counts lines and columns from 0', () => {
		expect(line_pos('ab\ncd\r\nef', 0)).toEqual({ line: 0, ch: 0 });
		expect(line_pos('ab\ncd\r\nef', 4)).toEqual({ line: 1, ch: 1 });
		expect(line_pos('ab\ncd\r\nef', 8)).toEqual({ line: 2, ch: 1 });
	});
});

describe('text_hit_span', () => {
	it('spans the terms where they stand close, else the earliest term', () => {
		const text = 'Gott ist hier. Viel später: sei du mein Gott, Amen.';
		const span = text_hit_span(text, query_terms('Gott sei du mein'))!;
		expect(text.slice(span[0], span[1])).toBe('sei du mein Gott');
		const far = `Herz ${'x '.repeat(20)}treu`;
		expect(text_hit_span(far, ['treu', 'herz'])).toEqual([0, 4]);
		expect(text_hit_span('Nichts', ['glaube'])).toBeNull();
	});
});

describe('text_hit_position', () => {
	it('finds the hit across lines below the frontmatter', () => {
		const raw = '---\ntitle: Psalm\n---\nErste Zeile.\r\nHerr,\n  mein Gott, du bist.\n';
		expect(text_hit_position(raw, query_terms('"herr mein gott"'))).toEqual({
			from: { line: 4, ch: 0 },
			to: { line: 5, ch: 11 },
		});
		expect(text_hit_position(raw, ['psalm'])).toBeNull();
	});
});
