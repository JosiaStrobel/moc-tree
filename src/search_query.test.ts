import { describe, expect, it } from 'vitest';
import { fold, matches_all, query_terms, term_rank, TermRank, text_rank } from './search_query';

describe('fold', () => {
	it('drops case and accents', () => {
		expect(fold('Ähnlichkeit Müller ÉCOLE')).toBe('ahnlichkeit muller ecole');
	});
});

describe('query_terms', () => {
	it('splits words and keeps quoted phrases together', () => {
		expect(query_terms('  Licht  "Brechung   an" Linse ')).toEqual(['licht', 'brechung an', 'linse']);
	});

	it('accepts German quotes and an unclosed phrase', () => {
		expect(query_terms('„neue Welt“ alt')).toEqual(['neue welt', 'alt']);
		expect(query_terms('optik "brech')).toEqual(['optik', 'brech']);
	});

	it('drops duplicates and empty phrases', () => {
		expect(query_terms('Optik optik ""')).toEqual(['optik']);
		expect(query_terms('   ')).toEqual([]);
	});
});

describe('term_rank', () => {
	it('tells text start, word start and inside a word apart', () => {
		expect(term_rank('linsen und optik', 'lin')).toBe(TermRank.TEXT_START);
		expect(term_rank('brechung an linsen', 'lin')).toBe(TermRank.WORD_START);
		expect(term_rank('sammellinse', 'lin')).toBe(TermRank.INSIDE);
		expect(term_rank('optik', 'lin')).toBeNull();
	});

	it('takes the best of several places', () => {
		expect(term_rank('sammellinse und linse', 'lin')).toBe(TermRank.WORD_START);
	});

	it('counts a word after a sign as word start', () => {
		expect(term_rank('optik (2)', '2')).toBe(TermRank.WORD_START);
		expect(term_rank('a-linse', 'linse')).toBe(TermRank.WORD_START);
	});
});

describe('text_rank', () => {
	it('needs every term', () => {
		expect(text_rank('brechung an linsen', ['linse', 'brech'])).toBe(TermRank.WORD_START);
		expect(text_rank('brechung an linsen', ['linse', 'spiegel'])).toBeNull();
	});

	it('ranks text start only for the first term', () => {
		expect(text_rank('linsen und optik', ['lin', 'opt'])).toBe(TermRank.TEXT_START);
		expect(text_rank('linsen und optik', ['opt', 'lin'])).toBe(TermRank.WORD_START);
	});

	it('ranks lowest if any term is inside a word', () => {
		expect(text_rank('linsen und optik', ['lin', 'tik'])).toBe(TermRank.INSIDE);
	});
});

describe('matches_all', () => {
	it('folds the text and needs every term', () => {
		expect(matches_all('Römer 12.md', ['romer', '12'])).toBe(true);
		expect(matches_all('Römer 12.md', ['romer', '13'])).toBe(false);
		expect(matches_all('Römer 12.md', [])).toBe(true);
	});
});
