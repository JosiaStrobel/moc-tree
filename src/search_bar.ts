/** Search field of the structure sidebar with the switch for the text search. */
import { type App, SearchComponent, setIcon, setTooltip } from 'obsidian';
import { t } from './i18n';
import { parse_search_options, type SearchOptions } from './search_options';
import { query_terms } from './search_query';
import type { TextIndex } from './text_index';

/** Local storage key (per device and vault) for the search options. */
const SEARCH_OPTIONS_KEY = 'moc-tree-search-options';

/**
 * Search field and text search switch (in the toolbar above, where it has room also on phones);
 * `on_change` runs after the query or the switch changed.
 */
export class SearchBar {
	query = '';
	private readonly search: SearchComponent;
	private readonly toggle_el: HTMLElement;
	private options: SearchOptions;

	constructor(
		parent_el: HTMLElement,
		toolbar_el: HTMLElement,
		private readonly app: App,
		private readonly text_index: TextIndex,
		private readonly on_change: () => void,
	) {
		this.options = parse_search_options(app.loadLocalStorage(SEARCH_OPTIONS_KEY));
		const row = parent_el.createDiv({ cls: 'moc-tree-search-row' });
		this.search = new SearchComponent(row).onChange((value) => {
			this.query = value;
			this.on_change();
		});
		this.toggle_el = toolbar_el.createDiv({ cls: 'clickable-icon nav-action-button moc-tree-text-toggle' });
		setIcon(this.toggle_el, 'file-text');
		this.toggle_el.addEventListener('click', () => this.set_text_search(!this.options.textSearch));
		this.update_toggle();
		if (this.options.textSearch) app.workspace.onLayoutReady(() => text_index.start());
	}

	/** True if the note text is searched too. */
	get text_search(): boolean {
		return this.options.textSearch;
	}

	/** True while the text search is on but the note text is still being read. */
	get reading(): boolean {
		return this.options.textSearch && query_terms(this.query).length > 0 && !this.text_index.ready;
	}

	/** Empty the search field. */
	clear(): void {
		this.search.setValue('');
		this.query = '';
	}

	/** Switch the text search on (reads the note text) or off (frees it) and remember it on this device. */
	private set_text_search(on: boolean): void {
		this.options = { ...this.options, textSearch: on };
		this.app.saveLocalStorage(SEARCH_OPTIONS_KEY, this.options);
		if (on) this.text_index.start();
		else this.text_index.stop();
		this.update_toggle();
		this.on_change();
	}

	/** Show the switch state; the placeholder tells it on touch devices, where there is no tooltip. */
	private update_toggle(): void {
		const on = this.options.textSearch;
		this.toggle_el.toggleClass('is-active', on);
		this.toggle_el.setAttr('aria-pressed', String(on));
		setTooltip(this.toggle_el, t(on ? 'view.text_search_off' : 'view.text_search_on'));
		this.search.setPlaceholder(t(on ? 'view.search_placeholder_text' : 'view.search_placeholder'));
	}
}
