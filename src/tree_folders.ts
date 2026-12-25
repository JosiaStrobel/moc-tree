import { type App, Keymap, Menu, type PaneType, setIcon, setTooltip, type TFile } from 'obsidian';
import type { ExpandStore } from './expand_store';
import { FolderSuggestModal } from './folder_suggest_modal';
import {
	build_folder_tree,
	filter_folder_tree,
	folder_chain,
	folder_paths,
	type FileNode,
	type FolderFile,
	type FolderNode,
} from './folder_tree';
import { t } from './i18n';
import { EXPANDABLE_ROW } from './menu_panel';
import { add_search_in_item } from './search_in_item';
import { is_in_folders } from './scope';
import { query_terms } from './search_query';
import type { ScopeArea, SearchScope } from './search_scope';
import { read_title } from './structure_frontmatter';
import type { TreeClipboard } from './tree_clipboard';
import type { TreeDrag } from './tree_drag';
import { MAX_INDENT_DEPTH } from './tree_row';
import { render_section } from './tree_sections';

/** CSS class of the folders section. */
export const FOLDERS_SECTION = 'moc-tree-folders';

/**
 * Trees of the shown real folders with all files (notes, images, PDFs …); missing or empty
 * folders give no tree. Read-only, nothing is written.
 */
export function collect_folder_trees(app: App, shown: readonly string[]): FolderNode[] {
	if (shown.length === 0) return [];
	const files = collect_folder_files(app, shown);
	return shown.map((root) => build_folder_tree(root, files)).filter((tree) => tree.file_count > 0);
}

/** All files below the given folders with their display names (notes: title, else file name). */
export function collect_folder_files(app: App, roots: readonly string[]): FolderFile[] {
	const files: FolderFile[] = [];
	if (roots.length === 0) return files;
	for (const file of app.vault.getFiles()) {
		if (!roots.some((root) => file.path.startsWith(`${root}/`))) continue;
		if (file.extension !== 'md') {
			files.push({ path: file.path, name: file.name, is_note: false });
			continue;
		}
		const title = read_title(app.metadataCache.getFileCache(file)?.frontmatter);
		files.push({ path: file.path, name: title ?? file.basename, is_note: true });
	}
	return files;
}

/** Trees reduced to the search hits inside the scope's `area`; unchanged without a query. */
export function visible_folder_trees(trees: readonly FolderNode[], query: string, area: ScopeArea | null = null): FolderNode[] {
	if (query_terms(query).length === 0) return [...trees];
	if (area && !area.section) return [];
	return trees.map((tree) => filter_folder_tree(tree, query, area?.file)).filter((tree): tree is FolderNode => tree !== null);
}

/** All folder positions of the section, e.g. for "Collapse all". */
export function all_folder_keys(trees: readonly FolderNode[]): string[] {
	return trees.flatMap(folder_paths);
}

/** Expand the section and the folders down to a note; false if the note is in no shown folder. */
export function expand_to_folder_note(expand: ExpandStore, trees: readonly FolderNode[], path: string): boolean {
	const chain = folder_chain(
		trees.map((tree) => tree.path),
		path,
	);
	if (chain === null) return false;
	expand.set_folders_collapsed(false);
	expand.set(chain, true);
	return true;
}

/** Change the list of shown folders in the settings and save. */
export type ShownFoldersUpdate = (change: (folders: string[]) => string[]) => Promise<void>;

/** What folder rows need from the sidebar, in the section and embedded in the tree. */
export interface FolderRowHost {
	app: App;
	expand: ExpandStore;
	/** Drag source for filing notes into folders (desktop only). */
	drag: TreeDrag | null;
	/** "Also file in" picks a note here; "Put here" on a folder files it. */
	clipboard: TreeClipboard;
	rerender: () => void;
	/** File actions (default app, rename, delete, other plugins' items) for a file's menu. */
	file_actions: (menu: Menu, file: TFile) => void;
	/** Limit the search to a folder ("Search in folder"). */
	search_in: (scope: SearchScope, name: string) => void;
}

/** What the folders section needs from the sidebar. */
export interface FolderSectionHost extends FolderRowHost {
	/** The shown folders from the settings, the roots of the section. */
	shown: readonly string[];
	update_shown: ShownFoldersUpdate;
	/** Extra context menu items of a section root, e.g. "Embed in structure". */
	add_root_items: (menu: Menu, folder: string) => void;
}

/** How folder rows are rendered: in the section or embedded below a note of the tree. */
export interface FolderRows {
	host: FolderRowHost;
	/** Search active: every folder is open, the stored state is ignored. */
	filtering: boolean;
	/** Prepended to the expand keys, so an embedded copy keeps its own state; '' in the section. */
	prefix: string;
	/** Extra context menu items of a top folder (depth 0); section only. */
	root_items?: (menu: Menu, node: FolderNode) => void;
}

/** Section with the shown real folders; `filtering` opens every folder and ignores the stored state. */
export function render_folders(
	parent_el: HTMLElement,
	host: FolderSectionHost,
	trees: readonly FolderNode[],
	filtering: boolean,
): void {
	if (trees.length === 0) return;
	render_section(parent_el, {
		cls: FOLDERS_SECTION,
		icon: 'folder-tree',
		heading: t('view.folders_heading'),
		count: trees.reduce((sum, tree) => sum + tree.file_count, 0),
		collapsed: !filtering && host.expand.folders_collapsed,
		toggle: () => {
			host.expand.set_folders_collapsed(!host.expand.folders_collapsed);
			host.rerender();
		},
		setup_header: (header) => add_folder_button(header, host),
		render_rows: (el) => {
			const rows: FolderRows = {
				host,
				filtering,
				prefix: '',
				root_items: (menu, node) => {
					add_remove_item(menu, host, node.path);
					host.add_root_items(menu, node.path);
				},
			};
			for (const tree of trees) render_folder(el, rows, tree, 0);
		},
	});
}

/** "+" in the section header: pick a vault folder that is not shown yet and add it. */
function add_folder_button(header: HTMLElement, host: FolderSectionHost): void {
	const button = header.createDiv({ cls: 'clickable-icon moc-tree-section-action' });
	setIcon(button, 'plus');
	setTooltip(button, t('view.folders_add'));
	button.addEventListener('click', (event) => {
		event.stopPropagation();
		new FolderSuggestModal(
			host.app,
			(folder) => void host.update_shown((folders) => [...folders, folder.path]),
			(folder) => {
				return !host.shown.includes(folder.path) && !is_in_folders(folder.path, host.shown);
			},
		).open();
	});
}

/** Create a row with the shared tree classes (listeners are added by the caller). */
function create_folder_row(
	item_el: HTMLElement,
	node: FolderNode | FileNode,
	depth: number,
	is_open: boolean,
	key: string,
): HTMLElement {
	const row = item_el.createDiv({ cls: 'tree-item-self is-clickable moc-tree-row' });
	row.addClass(node.kind === 'folder' ? 'moc-tree-moc' : 'moc-tree-note');
	row.toggleClass(EXPANDABLE_ROW, node.kind === 'folder');
	row.toggleClass('is-open', is_open);
	row.dataset.depth = String(Math.min(depth, MAX_INDENT_DEPTH));
	row.dataset.key = key;
	if (node.kind === 'file') row.dataset.path = node.path;
	else setIcon(row.createDiv({ cls: 'moc-tree-row-icon' }), is_open ? 'folder-open' : 'folder');
	row.createDiv({ cls: 'tree-item-inner', text: node.name });
	if (node.kind === 'folder') row.createDiv({ cls: 'moc-tree-count', text: String(node.file_count) });
	return row;
}

/** Subfolders and files of a real folder, each at `depth`; used below an open folder or embed. */
export function render_folder_children(parent_el: HTMLElement, rows: FolderRows, node: FolderNode, depth: number): void {
	for (const child of node.children) {
		if (child.kind === 'folder') render_folder(parent_el, rows, child, depth);
		else render_file(parent_el, rows, child, depth);
	}
}

/** One real folder; open folders render subfolders and notes. Shift-click toggles the whole subtree. */
function render_folder(parent_el: HTMLElement, rows: FolderRows, node: FolderNode, depth: number): void {
	const { host, prefix } = rows;
	const key = prefix + node.path;
	const item = parent_el.createDiv({ cls: 'tree-item' });
	const is_open = rows.filtering || host.expand.has(key);
	const row = create_folder_row(item, node, depth, is_open, key);
	const toggle_subtree = (open: boolean) => {
		host.expand.set(
			folder_paths(node).map((path) => prefix + path),
			open,
		);
		host.rerender();
	};
	row.addEventListener('click', (event) => {
		if (event.shiftKey) toggle_subtree(!is_open);
		else {
			host.expand.toggle(key);
			host.rerender();
		}
	});
	row.addEventListener('contextmenu', (event) => {
		event.preventDefault();
		const menu = new Menu();
		add_search_in_item(menu, () => host.search_in({ kind: 'folder', path: node.path }, node.name));
		menu.addItem((entry) => entry.setTitle(t('menu.expand_all')).setIcon('chevrons-up-down').onClick(() => toggle_subtree(true)));
		menu.addItem((entry) => entry.setTitle(t('menu.collapse_all')).setIcon('chevrons-down-up').onClick(() => toggle_subtree(false)));
		if (depth === 0) rows.root_items?.(menu, node);
		menu.showAtMouseEvent(event);
	});
	if (!is_open) return;
	item.addClass('moc-tree-block');
	item.dataset.level = String(Math.min(depth + 1, MAX_INDENT_DEPTH));
	render_folder_children(item.createDiv({ cls: 'tree-item-children' }), rows, node, depth + 1);
}

/**
 * One file row: click opens it, modifier click or the menu opens a new tab. Every file (also PDFs,
 * images …) can be dragged onto a folder or picked with "Also file in" to file it in a MOC; the
 * file itself stays untouched.
 */
function render_file(parent_el: HTMLElement, rows: FolderRows, node: FileNode, depth: number): void {
	const host = rows.host;
	const row = create_folder_row(parent_el.createDiv({ cls: 'tree-item' }), node, depth, false, rows.prefix + node.path);
	host.drag?.attach_source(row, node.path, null);
	const pending = host.clipboard.pending;
	if (pending?.path === node.path && pending.name !== undefined) row.addClass('moc-tree-picked');
	const open = (new_tab: PaneType | boolean) => {
		const file = host.app.vault.getFileByPath(node.path);
		if (file) void host.app.workspace.getLeaf(new_tab).openFile(file);
	};
	row.addEventListener('click', (event) => open(Keymap.isModEvent(event)));
	row.addEventListener('contextmenu', (event) => {
		event.preventDefault();
		const menu = new Menu();
		add_file_in_item(menu, host, node);
		// "Open", "Open in new tab" … come with the file actions.
		const file = host.app.vault.getFileByPath(node.path);
		if (file) host.file_actions(menu, file);
		menu.showAtMouseEvent(event);
	});
}

/** "Remove from shown folders" for a section root; the folder itself stays untouched. */
function add_remove_item(menu: Menu, host: FolderSectionHost, path: string): void {
	menu.addSeparator();
	menu.addItem((entry) =>
		entry
			.setTitle(t('menu.remove_shown_folder'))
			.setIcon('eye-off')
			.onClick(() => void host.update_shown((folders) => folders.filter((folder) => folder !== path))),
	);
}

/** "Also file in" for a note: pick it, then "Put here" on a folder files it. */
function add_file_in_item(menu: Menu, host: FolderRowHost, node: FileNode): void {
	menu.addSeparator();
	menu.addItem((entry) =>
		entry
			.setTitle(t('menu.also_file_in'))
			.setIcon('copy-plus')
			.onClick(() => host.clipboard.set({ path: node.path, from: null, copy: true, name: node.name })),
	);
}
