import { debounce, ItemView, type Menu, Notice, Platform, type TAbstractFile, type TFile, type WorkspaceLeaf } from 'obsidian';
import { on_back_gesture } from './back_gesture';
import { add_file_actions } from './file_actions';
import { color_class } from './branch_color';
import { position_key } from './expand_state';
import { ExpandStore } from './expand_store';
import { keep_row_visible, sibling_position } from './row_scroll';
import { SearchBar } from './search_bar';
import { scope_name, type SearchScope } from './search_scope';
import { TextIndex } from './text_index';
import { t } from './i18n';
import { MenuPanel } from './menu_panel';
import { type PluginSettings, TREE_SIZES } from './settings';
import { child_entries, describe_note, type StructureIndex } from './structure_index';
import type { MoveAction } from './structure_moves';
import type { StructureStore } from './structure_store';
import { TreeClipboard } from './tree_clipboard';
import { TreeDrag } from './tree_drag';
import { TreeEntries } from './tree_entries';
import { build_search_filter, find_positions, text_search_paths, with_embed_hits } from './tree_find';
import {
	add_embed_in_structure_item,
	collect_embedded_folders,
	embed_reveal,
	embedded_hits,
	type EmbedView,
} from './tree_embeds';
import { subtree_keys } from './tree_keys';
import { find_row, flash_row, mark_active_rows } from './tree_active';
import { is_in_folders } from './scope';
import { render_pending_bar } from './tree_pending_bar';
import { render_orphans, render_trash, type SectionHost } from './tree_sections';
import {
	all_folder_keys,
	collect_folder_trees,
	expand_to_folder_note,
	FOLDERS_SECTION,
	render_folders,
	type ShownFoldersUpdate,
	visible_folder_trees,
} from './tree_folders';
import { render_toolbar } from './tree_toolbar';

export const STRUCTURE_VIEW_TYPE = 'moc-tree-structure';

/** Delay before redrawing after media files in shown folders change, in ms. */
const MEDIA_REDRAW_DELAY_MS = 300;

/** Maximum number of search hits shown. */
const MAX_SEARCH_HITS = 500;

/** Style a top-level folder as chapter heading; its branch color applies to everything inside. */
function mark_root(item: HTMLElement | null, index: StructureIndex, path: string | null): void {
	if (!item) return;
	item.addClass('moc-tree-root');
	const color = path === null ? undefined : index.colors.get(path);
	if (color) item.addClasses(['moc-tree-branch', color_class(color)]);
}

/**
 * Sidebar with search, the MOC tree, shown real folders, the orphan list and the trash.
 * Row listeners are attached to row elements directly; they are dropped with the rows on re-render.
 */
export class StructureView extends ItemView {
	private readonly expand: ExpandStore;
	/** Drag and drop on desktop only; touch uses the context menu. */
	private readonly drag: TreeDrag | null;
	/** Entry picked with "Move" or "Also file in", put with "Put here" (touch-friendly moving). */
	private readonly clipboard = new TreeClipboard(() => this.render());
	private readonly entries: TreeEntries;
	/** Entry menu below the tree on phones, where Obsidian's menu would block scrolling. */
	private readonly panel: MenuPanel | null;
	private pending_el: HTMLElement | null = null;
	private search: SearchBar | null = null;
	/** Note text for the text search, read only while it is switched on. */
	private readonly text_index: TextIndex;
	private header_el: HTMLElement | null = null;
	private tree_el: HTMLElement | null = null;
	/** Real folders below embeds, read on every render. */
	private embed_view: EmbedView = { folders: { trees: new Map(), problems: new Map() }, hits: new Map() };
	/** Last revealed note and position, so repeated reveals cycle through all positions. */
	private reveal_cursor: { path: string; position: number } | null = null;

	constructor(
		leaf: WorkspaceLeaf,
		private readonly store: StructureStore,
		private readonly get_settings: () => PluginSettings,
		private readonly update_shown_folders: ShownFoldersUpdate,
	) {
		super(leaf);
		this.expand = new ExpandStore(this.app);
		const move: MoveAction = (request) => this.store.move(request);
		this.drag = Platform.isMobile ? null : new TreeDrag(this.app, () => this.store.get_index(), move);
		this.drag?.attach_keys(this);
		this.text_index = new TextIndex(this.app, () => text_search_paths(this.store.get_index()));
		this.panel = Platform.isPhone ? new MenuPanel(this.containerEl) : null;
		this.entries = new TreeEntries({
			app: this.app,
			get_settings,
			expand: this.expand,
			drag: this.drag,
			clipboard: this.clipboard,
			rerender: () => this.render(),
			text_doc: (path) => this.text_index.get(path),
			embeds: () => this.embed_view,
			file_actions: (menu, file) => this.file_actions(menu, file),
			search_in: (scope, name) => this.search?.set_scope(scope, name),
			get_index: () => this.store.get_index(),
			move,
			find_row: (key) => (this.tree_el ? find_row(this.tree_el, key) : null),
			panel: this.panel,
			show_row: (row) => this.show_row(row),
		});
	}

	getViewType(): string {
		return STRUCTURE_VIEW_TYPE;
	}

	getDisplayText(): string {
		return t('view.title');
	}

	getIcon(): string {
		return 'list-tree';
	}

	async onOpen(): Promise<void> {
		this.expand.load();
		this.contentEl.empty();
		this.contentEl.addClass('moc-tree-view');
		const header = this.contentEl.createDiv({ cls: 'moc-tree-header' });
		this.header_el = header;
		const toolbar = render_toolbar(header, [
			{
				icon: 'locate-fixed',
				label: t('command.reveal_active'),
				action: () => {
					const file = this.app.workspace.getActiveFile();
					if (file) this.reveal(file.path);
				},
			},
			{ icon: 'chevrons-down-up', label: t('view.collapse_all'), action: () => this.collapse_all() },
		]);
		this.addChild(this.text_index);
		this.search = new SearchBar(header, toolbar, this.app, this.text_index, () => this.render());
		this.register(() => this.search?.cancel());
		this.register(
			this.text_index.on_change(() => {
				if (this.search?.text_search && this.search.query.trim() !== '') this.render();
			}),
		);
		this.pending_el = header.createDiv({ cls: 'moc-tree-pending-bar' });
		this.tree_el = this.contentEl.createDiv({ cls: 'moc-tree-tree' });
		this.registerDomEvent(this.contentEl, 'pointerdown', (event) => this.entries.snippet.close_unless_inside(event.target));
		const panel = this.panel;
		if (panel) {
			this.registerDomEvent(this.contentEl, 'pointerdown', () => panel.on_pointerdown(), true);
			this.registerDomEvent(this.tree_el, 'click', (event) => panel.on_tree_click(event), true);
			this.register(() => panel.close());
			this.register(on_back_gesture(this.app.workspace, this.leaf, () => panel.back()));
		}
		this.registerDomEvent(this.contentEl, 'keydown', (event) => {
			if (event.key === 'Escape' && this.clipboard.pending) this.clipboard.set(null);
		});
		this.register(
			this.store.on_change(() => {
				this.text_index.refresh();
				const position = sibling_position(this.entries.marked_row);
				this.render();
				this.panel?.revalidate();
				// "Move up" and "Move down" keep the panel open: follow the entry to its new place.
				const row = this.panel ? this.entries.marked_row : null;
				if (row && position !== -1 && sibling_position(row) !== position) this.show_row(row);
			}),
		);
		this.registerEvent(
			this.app.vault.on('rename', (file, old_path) => {
				this.expand.rename(old_path, file.path);
				this.search?.rename(old_path, file.path, (scope) => scope_name(this.store.get_index(), scope));
			}),
		);
		this.registerEvent(this.app.workspace.on('file-open', () => this.mark_active()));
		// Notes refresh through the store; other files in shown folders fire no metadata events.
		const redraw = debounce(() => this.render(), MEDIA_REDRAW_DELAY_MS, true);
		const on_file = (file: TAbstractFile) => {
			const { trees, problems } = this.embed_view.folders;
			const embedded = [...trees.keys(), ...problems.keys()];
			if (is_in_folders(file.path, [...this.get_settings().shownFolders, ...embedded]) || embedded.includes(file.path)) {
				redraw();
			}
		};
		this.registerEvent(this.app.vault.on('create', on_file));
		this.registerEvent(this.app.vault.on('delete', on_file));
		this.register(() => redraw.cancel());
		this.render();
		await Promise.resolve();
	}

	/** Scroll just far enough to show `row` below the sticky header. */
	private show_row(row: HTMLElement): void {
		if (this.header_el) keep_row_visible(this.contentEl, this.header_el, row);
	}

	/** File actions for a file's context menu in the sidebar. */
	private file_actions(menu: Menu, file: TFile): void {
		add_file_actions(menu, this.app, file, this.get_settings().structureKey, this.store.get_index());
	}

	/** Collapse every folder in the tree. */
	private collapse_all(): void {
		const index = this.store.get_index();
		const folder_keys = all_folder_keys(collect_folder_trees(this.app, this.get_settings().shownFolders));
		this.expand.set([...index.roots.flatMap((root) => subtree_keys(index, [], root)), ...folder_keys], false);
		this.render();
	}

	/** Show a note in the tree: expand the way to it, scroll there and highlight it. */
	reveal(path: string): void {
		this.search?.clear();
		const index = this.store.get_index();
		const positions = find_positions(index, path);
		if (positions.length === 0) {
			const section = index.orphans.includes(path) ? 'moc-tree-orphans' : index.in_trash.has(path) ? 'moc-tree-trash' : null;
			if (section === 'moc-tree-orphans') this.expand.set_orphans_collapsed(false);
			if (section === 'moc-tree-trash') this.expand.set_trash_collapsed(false);
			const embed = section === null ? embed_reveal(index, path) : null;
			if (embed) {
				this.expand.set(embed.keys, true);
				this.render();
				if (this.tree_el) flash_row(find_row(this.tree_el, embed.row_key));
				return;
			}
			const trees = collect_folder_trees(this.app, this.get_settings().shownFolders);
			const in_folders = section === null && expand_to_folder_note(this.expand, trees, path);
			this.render();
			if (in_folders && this.tree_el) flash_row(find_row(this.tree_el, path, FOLDERS_SECTION));
			else if (section === null) new Notice(t('notice.reveal_missing'));
			else if (this.tree_el) flash_row(find_row(this.tree_el, position_key([], path), section));
			return;
		}
		const cursor = this.reveal_cursor;
		const position = cursor?.path === path ? (cursor.position + 1) % positions.length : 0;
		this.reveal_cursor = { path, position };
		const chain = positions[position] ?? [];
		this.expand.set(
			chain.map((folder, depth) => position_key(chain.slice(0, depth), folder)),
			true,
		);
		this.render();
		if (this.tree_el) flash_row(find_row(this.tree_el, position_key(chain, path)));
	}

	/** Mark the active note and the way to it. */
	private mark_active(): void {
		if (this.tree_el) mark_active_rows(this.tree_el, this.app.workspace.getActiveFile()?.path);
	}

	/** Rebuild the tree from the current index and search. */
	private render(): void {
		const tree_el = this.tree_el;
		if (!tree_el) return;
		const index = this.store.get_index();
		this.entries.snippet.close();
		tree_el.empty();
		this.clipboard.revalidate(index, (path) => this.app.vault.getFileByPath(path) !== null);
		if (this.pending_el) render_pending_bar(this.pending_el, index, this.clipboard);
		for (const size of TREE_SIZES) this.contentEl.toggleClass(`mod-size-${size}`, size === this.get_settings().treeSize);

		const all_folders = collect_folder_trees(this.app, this.get_settings().shownFolders);
		if (index.roots.length === 0 && index.orphans.length === 0 && index.trash.length === 0 && all_folders.length === 0) {
			tree_el.createDiv({ cls: 'pane-empty', text: t('view.empty') });
			return;
		}
		const search = this.search;
		const query = search?.query ?? '';
		const text_docs = search?.text_search ? (paths: readonly string[]) => this.text_index.docs_for(paths) : null;
		const embedded = collect_embedded_folders(this.app, index, this.get_settings());
		const found = build_search_filter(index, query, MAX_SEARCH_HITS, text_docs, search?.scope ?? null);
		const area = found?.area ?? null;
		const hits = embedded_hits(index, embedded, query, area);
		this.embed_view = { folders: embedded, hits };
		const filter = found && with_embed_hits(index, found, hits.keys());
		const folders = visible_folder_trees(all_folders, query, area);
		if (search?.reading) tree_el.createDiv({ cls: 'moc-tree-search-hint', text: t('view.reading_text') });
		const any_hit = filter && [...filter.matches, ...filter.text, ...filter.similar].length + hits.size > 0;
		if (filter && !any_hit && folders.length === 0) {
			tree_el.createDiv({ cls: 'pane-empty', text: t('view.no_results') });
			return;
		}
		for (const root of index.roots) {
			if (root === index.start) {
				// The start MOC itself stays hidden; its children form the ordered top level.
				for (const child of child_entries(index, root, new Set([root]))) {
					const item = this.entries.render(tree_el, index, child, [root], filter);
					if (child.kind === 'moc') mark_root(item, index, child.path);
				}
			} else {
				mark_root(this.entries.render(tree_el, index, describe_note(index, root), [], filter), index, root);
			}
		}
		const host = this.section_host(index);
		const folder_host = {
			...host,
			shown: this.get_settings().shownFolders,
			update_shown: this.update_shown_folders,
			file_actions: (menu: Menu, file: TFile) => this.file_actions(menu, file),
			search_in: (scope: SearchScope, name: string) => this.search?.set_scope(scope, name),
			add_root_items: (menu: Menu, folder: string) =>
				add_embed_in_structure_item(menu, this.app, this.get_settings(), this.clipboard, folder),
		};
		render_folders(tree_el, folder_host, folders, filter !== null);
		render_orphans(tree_el, host, filter);
		// Search skips trashed notes, so the trash is only shown without a query.
		if (!filter && index.trash.length > 0) render_trash(tree_el, host);
		this.mark_active();
	}

	/** What the orphan and trash sections need from the sidebar. */
	private section_host(index: StructureIndex): SectionHost {
		return {
			app: this.app,
			settings: this.get_settings(),
			index,
			move: (request) => this.store.move(request),
			expand: this.expand,
			drag: this.drag,
			clipboard: this.clipboard,
			rerender: () => this.render(),
			render_row: (el, path, filter, in_trash) =>
				this.entries.render(el, index, describe_note(index, path), [], filter, in_trash),
		};
	}
}
