import { type App, Menu, Platform, type TFile } from 'obsidian';
import { add_color_item } from './branch_color_menu';
import { add_change_title_item } from './change_title';
import { can_create_shortcuts } from './command_shortcut';
import { ConvertNoteModal } from './convert_note_modal';
import { open_new_note_dialog } from './create_note';
import { t } from './i18n';
import { open_new_shortcut_dialog } from './new_shortcut';
import type { PluginSettings } from './settings';
import { convert_to_folder, convert_to_note, file_at } from './structure_actions';
import { display_name, type StructureIndex, type TreeEntry } from './structure_index';
import { add_trash_item } from './trash_actions';
import { add_embed_here_item } from './tree_embeds';
import { add_file_actions } from './file_actions';
import type { TreeClipboard } from './tree_clipboard';
import {
	add_file_at_top_item,
	add_pick_items,
	add_put_item,
	add_reorder_items,
	add_unfile_item,
	is_top_level,
} from './tree_menu_move';

/** Turn a folder into a note; asks where its children go if it still has some. */
function start_convert_to_note(
	app: App,
	settings: PluginSettings,
	index: StructureIndex,
	entry: TreeEntry,
	parent_path: string | null,
): void {
	const file = file_at(app, entry.path);
	if (!file) return;
	const key = settings.structureKey;
	const children = index.children.get(file.path) ?? [];
	if (children.length === 0) {
		void convert_to_note(app, key, file, [], null);
		return;
	}
	const parent = file_at(app, parent_path);
	const parent_note = parent ? index.notes.get(parent.path) : undefined;
	const parent_name = parent ? (parent_note ? display_name(parent_note) : parent.basename) : null;
	new ConvertNoteModal(app, entry.name, children.length, parent_name, (choice) => {
		void convert_to_note(app, key, file, children, choice === 'to_parent' ? parent : null);
	}).open();
}

/** Item that opens the note in the current tab. */
function add_open_item(menu: Menu, app: App, file: TFile, title: string): void {
	menu.addItem((item) =>
		item
			.setTitle(title)
			.setIcon('file-input')
			.onClick(() => void app.workspace.getLeaf(false).openFile(file)),
	);
}

/** Rarely used items: open, reorder, expand/collapse subtree, move, also file in. */
function add_more_items(
	menu: Menu,
	app: App,
	settings: PluginSettings,
	index: StructureIndex,
	clipboard: TreeClipboard,
	file: TFile,
	parent_path: string | null,
	toggle_subtree: ((expand: boolean) => void) | null,
	/** Which open items to show: shortcuts and embeds have "Open note" at the top, files an "Open" submenu. */
	open_items: 'all' | 'new_tab' | 'none',
	order: readonly string[] | null,
	reopen: ((order: string[]) => void) | null,
): void {
	if (open_items === 'all') add_open_item(menu, app, file, t('menu.open'));
	if (open_items !== 'none') {
		menu.addItem((item) =>
			item
				.setTitle(t('menu.open_new_tab'))
				.setIcon('file-plus-2')
				.onClick(() => void app.workspace.getLeaf('tab').openFile(file)),
		);
		menu.addSeparator();
	}
	add_reorder_items(menu, app, settings.structureKey, index, file.path, parent_path, order, reopen);
	if (toggle_subtree) {
		menu.addSeparator();
		menu.addItem((item) =>
			item
				.setTitle(t('menu.expand_all'))
				.setIcon('chevrons-up-down')
				.onClick(() => toggle_subtree(true)),
		);
		menu.addItem((item) =>
			item
				.setTitle(t('menu.collapse_all'))
				.setIcon('chevrons-down-up')
				.onClick(() => toggle_subtree(false)),
		);
	}
	menu.addSeparator();
	add_pick_items(menu, clipboard, file.path, parent_path);
}

/**
 * Context menu for a tree row: create, change title, convert, trash, reorder. Rarely used items appear
 * after "More …" on desktop; the API cannot change an open menu, so the menu reopens extended
 * at the same spot. On mobile they are always shown.
 */
export function show_entry_menu(
	app: App,
	settings: PluginSettings,
	index: StructureIndex,
	clipboard: TreeClipboard,
	entry: TreeEntry,
	parent_path: string | null,
	event: MouseEvent,
	/** Expands (true) or collapses (false) the folder with all subfolders; folders only. */
	toggle_subtree: ((expand: boolean) => void) | null = null,
	show_more = Platform.isMobile,
	/** Sibling order after reorder moves the index does not show yet. */
	order: readonly string[] | null = null,
): void {
	const file = file_at(app, entry.path);
	if (!file || entry.kind === 'dead') return;
	const is_folder = entry.kind === 'moc' || entry.kind === 'cycle';
	const menu = new Menu();
	// "Put here" comes first and highlighted, so a picked entry is filed with one tap.
	const put_here = entry.kind === 'moc' && add_put_item(menu, app, settings.structureKey, index, clipboard, file.path);
	const put_top =
		index.start !== null &&
		is_top_level(index, parent_path) &&
		add_put_item(menu, app, settings.structureKey, index, clipboard, index.start, t('menu.put_at_top'));
	// "Put below" also works on plain notes: the picked entry goes right after this row in its folder.
	const put_below =
		parent_path !== null &&
		add_put_item(menu, app, settings.structureKey, index, clipboard, parent_path, t('menu.put_below'), file.path);
	if (put_here || put_top || put_below) menu.addSeparator();
	// Clicks on shortcuts and embeds do not open the note, so "Open note" comes first.
	const opens_elsewhere = entry.command !== null || entry.kind === 'embed';
	if (opens_elsewhere) {
		add_open_item(menu, app, file, t('menu.open_note'));
		menu.addSeparator();
	}
	if (is_folder) {
		menu.addItem((item) =>
			item
				.setTitle(t('menu.new_note_here'))
				.setIcon('file-plus')
				.onClick(() => void open_new_note_dialog(app, settings, false, file)),
		);
		menu.addItem((item) =>
			item
				.setTitle(t('menu.new_folder_here'))
				.setIcon('folder-plus')
				.onClick(() => void open_new_note_dialog(app, settings, true, file)),
		);
		if (can_create_shortcuts(app)) {
			menu.addItem((item) =>
				item
					.setTitle(t('menu.new_shortcut_here'))
					.setIcon('square-arrow-out-up-right')
					.onClick(() => open_new_shortcut_dialog(app, settings, file)),
			);
		}
		if (entry.kind === 'moc') add_embed_here_item(menu, app, settings, file);
		// Only top-level folders carry a branch color; everything below inherits it.
		if (entry.kind === 'moc' && is_top_level(index, parent_path)) {
			add_color_item(menu, app, file, index.notes.get(file.path)?.color ?? null, event);
		}
		menu.addSeparator();
	}
	// Files other than notes (PDF, image …) have no frontmatter: no title, no folder, no trash tag.
	const is_attachment = index.notes.get(file.path)?.attachment === true;
	if (!is_attachment) add_change_title_item(menu, app, file);
	// Embeds stay plain notes: a structure list would hide the embedded folder.
	if (entry.kind !== 'embed' && !is_attachment) {
		menu.addItem((item) =>
			is_folder
				? item
						.setTitle(t('menu.to_note'))
						.setIcon('file')
						.onClick(() => start_convert_to_note(app, settings, index, entry, parent_path))
				: item
						.setTitle(t('menu.to_folder'))
						.setIcon('folder')
						.onClick(() => void convert_to_folder(app, settings.structureKey, file)),
		);
	}
	add_unfile_item(menu, app, settings.structureKey, index, file.path, parent_path);
	add_file_at_top_item(menu, app, settings.structureKey, index, file.path, parent_path);
	if (!is_attachment) add_trash_item(menu, app, settings, file);
	menu.addSeparator();
	const open_items = is_attachment ? 'none' : opens_elsewhere ? 'new_tab' : 'all';
	if (show_more) {
		// On mobile the menu stays open after "Move up"/"Move down", so an entry moves several steps quickly.
		const reopen = Platform.isMobile
			? (next: string[]) =>
					show_entry_menu(app, settings, index, clipboard, entry, parent_path, event, toggle_subtree, true, next)
			: null;
		add_more_items(menu, app, settings, index, clipboard, file, parent_path, toggle_subtree, open_items, order, reopen);
	} else {
		menu.addItem((item) =>
			item
				.setTitle(t('menu.more'))
				.setIcon('more-horizontal')
				.onClick(() => show_entry_menu(app, settings, index, clipboard, entry, parent_path, event, toggle_subtree, true)),
		);
	}
	if (is_attachment) add_file_actions(menu, app, file, settings.structureKey, index);
	menu.showAtMouseEvent(event);
}
