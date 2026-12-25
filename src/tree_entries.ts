/** Rows of the MOC tree: rendering, clicks and context menus of single entries. */
import { type App, Keymap, type Menu, Notice, type TFile } from 'obsidian';
import { run_shortcut, shortcut_state } from './command_shortcut';
import { DoubleClickTracker } from './double_click';
import { position_key } from './expand_state';
import type { ExpandStore } from './expand_store';
import { t } from './i18n';
import { EXPANDABLE_ROW, type MenuPanel } from './menu_panel';
import type { PluginSettings } from './settings';
import { child_entries, type StructureIndex, type TreeEntry } from './structure_index';
import type { MoveAction } from './structure_moves';
import type { TreeClipboard } from './tree_clipboard';
import { embed_problem_text, type EmbedView } from './tree_embeds';
import type { FolderNode } from './folder_tree';
import { render_folder_children } from './tree_folders';
import type { TreeDrag } from './tree_drag';
import { open_text_hit } from './open_text_hit';
import { text_snippet, type TextDoc } from './text_search';
import { is_hit, type SearchFilter } from './tree_find';
import { subtree_keys } from './tree_keys';
import { show_entry_menu } from './tree_menu';
import type { SearchScope } from './search_scope';
import { add_note_half, create_row, MAX_INDENT_DEPTH } from './tree_row';
import { TreeSnippet } from './tree_snippet';
import { show_trash_menu } from './trash_actions';

/** What the entry renderer needs from the sidebar. */
export interface EntryHost {
	app: App;
	get_settings: () => PluginSettings;
	expand: ExpandStore;
	/** Drag and drop on desktop only; touch uses the context menu. */
	drag: TreeDrag | null;
	clipboard: TreeClipboard;
	rerender: () => void;
	/** Prepared note text for snippets of text hits, if read. */
	text_doc: (path: string) => TextDoc | undefined;
	/** Real folders below embeds, read once per render. */
	embeds: () => EmbedView;
	/** File actions for the menus of files inside embeds. */
	file_actions: (menu: Menu, file: TFile) => void;
	/** Limit the search to a folder ("Search in folder"). */
	search_in: (scope: SearchScope, name: string) => void;
	/** Current structure, also for menus that stay open while it changes. */
	get_index: () => StructureIndex;
	move: MoveAction;
	/** Row currently drawn for a tree position. */
	find_row: (key: string) => HTMLElement | null;
	/** Entry menu below the tree; phones only. */
	panel: MenuPanel | null;
	/** Scroll just far enough to show a row. */
	show_row: (row: HTMLElement) => void;
}

/** Renders tree entries recursively and handles their clicks. */
export class TreeEntries {
	private readonly clicks = new DoubleClickTracker();
	/** Snippet field of text hits; closed on every redraw. */
	readonly snippet = new TreeSnippet();
	/** Position key of the row whose context menu is open; marked across redraws. */
	private menu_key: string | null = null;
	private menu_row: HTMLElement | null = null;
	/** Counts menu openings, so a reopened menu is not unmarked by the old one closing. */
	private menu_token = 0;

	constructor(private readonly host: EntryHost) {}

	/** Row whose menu is open, if it is currently drawn. */
	get marked_row(): HTMLElement | null {
		return this.menu_row?.isConnected ? this.menu_row : null;
	}

	/** Mark `row` as the target of the open menu; returns the unmark for the menu's close. */
	private mark_menu_row(key: string | null, row: HTMLElement): () => void {
		const token = ++this.menu_token;
		this.menu_key = key;
		// A reorder redraws the tree while the menu is open: the current row for the key replaces `row`.
		this.set_menu_row(row.isConnected || key === null ? row : this.host.find_row(key));
		return () => {
			if (token !== this.menu_token) return;
			this.menu_key = null;
			this.set_menu_row(null);
		};
	}

	/** Move the menu marker to `row` (null: none). */
	private set_menu_row(row: HTMLElement | null): void {
		this.menu_row?.removeClass('moc-tree-menu-target');
		this.menu_row = row;
		row?.addClass('moc-tree-menu-target');
	}

	/** One row with icon, name, markers and child count; expanded folders render their children. */
	render(
		parent_el: HTMLElement,
		index: StructureIndex,
		entry: TreeEntry,
		ancestors: readonly string[],
		filter: SearchFilter | null,
		in_trash = false,
	): HTMLElement | null {
		const { app, expand, drag, clipboard } = this.host;
		const path = entry.path;
		if (filter && (path === null || !(is_hit(filter, path) || filter.ancestors.has(path)))) return null;
		const item = parent_el.createDiv({ cls: 'tree-item' });
		const parent = ancestors[ancestors.length - 1] ?? null;
		const key = path === null ? null : position_key(ancestors, path);
		const embed = entry.kind === 'embed' && !in_trash ? this.embed_tree(entry, path, filter) : null;
		const expandable = (entry.kind === 'moc' || embed?.tree != null) && key !== null;
		const is_open = expandable && (expand.has(key) || (path !== null && (filter?.ancestors.has(path) ?? false)));
		const chain = path === null ? ancestors : [...ancestors, path];
		// Below the hidden start MOC, rows are indented as if it were not there.
		const depth = ancestors.length - (index.start !== null && ancestors[0] === index.start ? 1 : 0);
		const children = entry.kind === 'moc' && path !== null ? child_entries(index, path, new Set(chain), in_trash) : [];
		const text_hit = filter !== null && path !== null && filter.text.has(path);
		// Text hits open at the place the terms stand.
		const hit_terms = text_hit ? filter.terms : null;
		const open = (event: MouseEvent) => this.open_entry(entry, event, hit_terms);
		const snippet = () => {
			const doc = path === null ? undefined : this.host.text_doc(path);
			return doc && filter ? text_snippet(doc.text, filter.terms) : null;
		};
		// The marker handler needs the row, which exists only after create_row.
		let row_el: HTMLElement | null = null;
		const row_ref = () => row_el as HTMLElement;
		const row = create_row(item, index, entry, {
			key,
			depth,
			parent,
			is_open,
			is_match: path !== null && (filter?.matches.has(path) ?? false),
			is_similar: path !== null && (filter?.similar.has(path) ?? false),
			on_text_marker: text_hit ? () => this.snippet.toggle(row_ref(), snippet, open) : null,
			child_count: embed?.tree ? embed.tree.file_count : children.length,
			shortcut: entry.command === null ? null : shortcut_state(app, entry.command),
			embed_problem: embed?.problem ?? null,
		});
		row_el = row;
		row.toggleClass(EXPANDABLE_ROW, expandable);
		if (key !== null && key === this.menu_key) this.set_menu_row(row);
		if (text_hit) {
			row.addEventListener('pointerenter', (event) => {
				if (event.pointerType === 'mouse') this.snippet.show(row, snippet(), false, open);
			});
			row.addEventListener('pointerleave', (event) => {
				if (event.pointerType === 'mouse') this.snippet.hover_end(row, event.relatedTarget);
			});
		}
		if (expandable && path !== null && index.notes.get(path)?.has_body) {
			add_note_half(row, t('view.open_folder_note'), open);
		}
		if (!in_trash) drag?.attach_row(row, entry, parent, is_open ? (children[0]?.path ?? null) : null);
		const pending = clipboard.pending;
		if (!in_trash && pending?.path === path && pending.from === parent) row.addClass('moc-tree-picked');
		row.addEventListener('click', (event) => {
			if (expandable) this.click_folder(index, ancestors, key, entry, event);
			else if (embed?.problem) {
				new Notice(embed.problem);
				open(event);
			}
			else if (entry.command !== null && !in_trash && !Keymap.isModEvent(event)) {
				run_shortcut(app, entry.command, () => open(event));
			} else open(event);
		});
		row.addEventListener('contextmenu', (event) => {
			event.preventDefault();
			if (in_trash) {
				show_trash_menu(app, this.host.get_settings(), index, entry, event);
				return;
			}
			const toggle =
				expandable && path !== null
					? (open: boolean) => this.toggle_subtree(subtree_keys(index, ancestors, path), open)
					: null;
			const mark = () => this.mark_menu_row(key, row);
			const { get_index, move, search_in, panel } = this.host;
			show_entry_menu({
				app,
				settings: this.host.get_settings(),
				index,
				get_index,
				move,
				clipboard,
				entry,
				parent_path: parent,
				event,
				toggle_subtree: toggle,
				mark,
				search_in,
				panel,
			});
			// The panel makes the tree shorter; keep the pressed row in view.
			if (panel) this.host.show_row(row);
		});

		if (is_open && path !== null) {
			const children_el = item.createDiv({ cls: 'tree-item-children' });
			// The whole open folder (header row and children) forms one surface, shaded by level.
			item.addClass('moc-tree-block');
			item.dataset.level = String(Math.min(depth + 1, MAX_INDENT_DEPTH));
			if (embed?.tree && key !== null) {
				// Embedded folder rows get keys below this position, so each copy keeps its own state.
				const rows = { host: this.host, filtering: filter !== null, prefix: `${key}\n` };
				render_folder_children(children_el, rows, embed.tree, depth + 1);
			}
			for (const child of children) this.render(children_el, index, child, chain, filter, in_trash);
		}
		return item;
	}

	/**
	 * Folder tree shown below an embed (while searching: only the hits), or the reason why
	 * nothing can be shown. Both null during a search without hits inside.
	 */
	private embed_tree(
		entry: TreeEntry,
		path: string | null,
		filter: SearchFilter | null,
	): { tree: FolderNode | null; problem: string | null } | null {
		const folder = entry.folder;
		if (folder === null || path === null) return null;
		const { folders, hits } = this.host.embeds();
		const problem = folders.problems.get(folder);
		if (problem) return { tree: null, problem: embed_problem_text(problem, folder) };
		return { tree: (filter ? hits.get(path) : folders.trees.get(folder)) ?? null, problem: null };
	}

	/**
	 * Click on a folder: toggle it; Shift toggles the whole subtree; a double click (or modifier
	 * click) opens the folder note. The second click of a double click undoes the first toggle.
	 */
	private click_folder(
		index: StructureIndex,
		ancestors: readonly string[],
		key: string,
		entry: TreeEntry,
		event: MouseEvent,
	): void {
		if (event.shiftKey && entry.path !== null) {
			event.preventDefault();
			this.toggle_subtree(subtree_keys(index, ancestors, entry.path), !this.host.expand.has(key));
			return;
		}
		if (Keymap.isModEvent(event)) {
			this.open_entry(entry, event);
			return;
		}
		const is_double = this.clicks.click(key, event.timeStamp);
		this.host.expand.toggle(key);
		this.host.rerender();
		if (is_double) this.open_entry(entry, event);
	}

	/** Expand or collapse a set of tree positions at once. */
	private toggle_subtree(keys: readonly string[], open: boolean): void {
		this.host.expand.set(keys, open);
		this.host.rerender();
	}

	/** Open the note of a row, at the hit if `hit_terms` are given; modifier click opens a new tab. */
	private open_entry(entry: TreeEntry, event: MouseEvent, hit_terms: readonly string[] | null = null): void {
		const app = this.host.app;
		const file: TFile | null = entry.path === null ? null : app.vault.getFileByPath(entry.path);
		if (!file) {
			new Notice(t('view.marker.dead'));
			return;
		}
		const new_tab = Keymap.isModEvent(event);
		if (hit_terms) void open_text_hit(app, file, hit_terms, new_tab);
		else void app.workspace.getLeaf(new_tab).openFile(file);
	}
}
