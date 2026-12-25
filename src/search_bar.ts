/** Search field of the structure sidebar with the switch for the text search. */
import { type App, debounce, SearchComponent, setIcon, setTooltip } from 'obsidian';
import { t } from './i18n';
import { parse_search_options, type SearchOptions } from './search_options';
import { query_terms } from './search_query';
import { rename_scope, type SearchScope } from './search_scope';
import type { TextIndex } from './text_index';

/** Local storage key (per device and vault) for the search options. */
const SEARCH_OPTIONS_KEY = 'moc-tree-search-options';

/** Typing pause before the search starts, in ms. */
const SEARCH_DELAY_MS = 500;

/**
 * Search field and text search switch (first button of the toolbar, which follows the field on phones);
 * `on_change` runs after the query or the switch changed.
 */
export class SearchBar {
	/** Query the tree is filtered by; follows the field after a typing pause. */
	query = '';
	/** Folder the search is limited to ("Search in folder"); not stored, so a restart searches everywhere. */
	scope: SearchScope | null = null;
	private scope_name = '';
	private readonly search: SearchComponent;
	private readonly toggle_el: HTMLElement;
	private readonly scope_el: HTMLElement;
	private options: SearchOptions;
	private readonly schedule_search = debounce(() => this.search_now(), SEARCH_DELAY_MS, true);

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
			if (value === '') this.search_now();
			else this.schedule_search();
		});
		this.search.inputEl.addEventListener('keydown', (event) => {
			if (event.key === 'Enter' && !event.isComposing) this.search_now();
		});
		this.scope_el = parent_el.createDiv({ cls: 'moc-tree-search-scope' });
		this.toggle_el = toolbar_el.createDiv({ cls: 'clickable-icon nav-action-button moc-tree-text-toggle' });
		// First button, so it is next to the search field on phones.
		toolbar_el.prepend(this.toggle_el);
		setIcon(this.toggle_el, 'file-text');
		this.toggle_el.addEventListener('click', () => this.set_text_search(!this.options.textSearch));
		this.update_toggle();
		if (this.options.textSearch) app.workspace.onLayoutReady(() => text_index.start());
	}

	/** Search for the typed text without waiting for the typing pause. */
	private search_now(): void {
		if (this.take_query()) this.on_change();
	}

	/** Take over the typed text as query; true if it changed. */
	private take_query(): boolean {
		this.cancel();
		const value = this.search.getValue();
		if (value === this.query) return false;
		this.query = value;
		return true;
	}

	/** Drop a search that still waits for the typing pause. */
	cancel(): void {
		this.schedule_search.cancel();
	}

	/** True if the note text is searched too. */
	get text_search(): boolean {
		return this.options.textSearch;
	}

	/** True while the text search is on but the note text is still being read. */
	get reading(): boolean {
		return this.options.textSearch && query_terms(this.query).length > 0 && !this.text_index.ready;
	}

	/** Limit the search to a folder (null: everywhere) and put the cursor into the field. */
	set_scope(scope: SearchScope | null, name = ''): void {
		this.scope = scope;
		this.scope_name = name;
		this.render_scope();
		this.update_toggle();
		if (scope) this.search.inputEl.focus();
		this.take_query();
		this.on_change();
	}

	/** Follow a renamed note or folder; `name` is the scope's new display name. */
	rename(old_path: string, new_path: string, name: (scope: SearchScope) => string): void {
		if (!this.scope) return;
		const scope = rename_scope(this.scope, old_path, new_path);
		if (scope === this.scope) return;
		this.scope = scope;
		this.scope_name = name(scope);
		this.render_scope();
		this.update_toggle();
	}

	/** Line "In: name ✕" under the field while the search is limited; empty (hidden) otherwise. */
	private render_scope(): void {
		this.scope_el.empty();
		if (!this.scope) return;
		this.scope_el.createSpan({ cls: 'moc-tree-search-scope-name', text: t('view.search_scope', { name: this.scope_name }) });
		const clear = this.scope_el.createDiv({ cls: 'clickable-icon moc-tree-search-scope-clear' });
		setIcon(clear, 'x');
		setTooltip(clear, t('view.search_scope_clear'));
		clear.addEventListener('click', () => this.set_scope(null));
	}

	/** Empty the search field. */
	clear(): void {
		this.search.setValue('');
		this.cancel();
		this.query = '';
	}

	/** Switch the text search on (reads the note text) or off (frees it) and remember it on this device. */
	private set_text_search(on: boolean): void {
		this.options = { ...this.options, textSearch: on };
		this.app.saveLocalStorage(SEARCH_OPTIONS_KEY, this.options);
		if (on) this.text_index.start();
		else this.text_index.stop();
		this.update_toggle();
		this.take_query();
		this.on_change();
	}

	/** Show the switch state; the placeholder tells it on touch devices, where there is no tooltip. */
	private update_toggle(): void {
		const on = this.options.textSearch;
		this.toggle_el.toggleClass('is-active', on);
		this.toggle_el.setAttr('aria-pressed', String(on));
		setTooltip(this.toggle_el, t(on ? 'view.text_search_off' : 'view.text_search_on'));
		const name = this.scope_name;
		this.search.setPlaceholder(
			this.scope
				? t(on ? 'view.search_placeholder_in_text' : 'view.search_placeholder_in', { name })
				: t(on ? 'view.search_placeholder_text' : 'view.search_placeholder'),
		);
	}
}
