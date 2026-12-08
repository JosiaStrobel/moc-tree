import { describe, expect, it } from 'vitest';
import { parse_search_options, SEARCH_OPTIONS_SCHEMA_VERSION } from './search_options';

describe('parse_search_options', () => {
	it('reads a valid state', () => {
		expect(parse_search_options({ schemaVersion: SEARCH_OPTIONS_SCHEMA_VERSION, textSearch: true }).textSearch).toBe(true);
	});

	it('falls back to text search off for missing, broken or unknown data', () => {
		for (const raw of [null, 'x', [], {}, { schemaVersion: 99, textSearch: true }, { schemaVersion: 1, textSearch: 'yes' }]) {
			expect(parse_search_options(raw)).toEqual({ schemaVersion: SEARCH_OPTIONS_SCHEMA_VERSION, textSearch: false });
		}
	});
});
