/** Search options of the structure sidebar, stored per device (no Obsidian dependency). */

/** Current version of the stored search options. */
export const SEARCH_OPTIONS_SCHEMA_VERSION = 1;

/** Search options as stored per device. */
export interface SearchOptions {
	schemaVersion: number;
	/** Also search the note text (builds the text index). */
	textSearch: boolean;
}

/** Validate stored data; unknown or broken data gives the defaults. */
export function parse_search_options(raw: unknown): SearchOptions {
	const options: SearchOptions = { schemaVersion: SEARCH_OPTIONS_SCHEMA_VERSION, textSearch: false };
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return options;
	const record = raw as Record<string, unknown>;
	if (record.schemaVersion !== SEARCH_OPTIONS_SCHEMA_VERSION) return options;
	if (typeof record.textSearch === 'boolean') options.textSearch = record.textSearch;
	return options;
}
