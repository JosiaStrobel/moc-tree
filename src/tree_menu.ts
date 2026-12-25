import { type App, type Menu, type PaneType, Platform, type TFile } from 'obsidian';
import { add_color_item, ColorPicker, type ShowChoice } from './branch_color_menu';
import { add_change_title_item } from './change_title';
import { can_create_shortcuts } from './command_shortcut';
import { ConvertNoteModal } from './convert_note_modal';
import { open_new_note_dialog } from './create_note';
import { t } from './i18n';
import { open_new_shortcut_dialog } from './new_shortcut';
import type { PluginSettings } from './settings';
import { convert_to_folder, convert_to_note, file_at } from './structure_actions';
import { display_name, type StructureIndex, type TreeEntry } from './structure_index';
import type { MoveAction } from './structure_moves';
import { add_trash_item } from './trash_actions';
import { add_embed_here_item } from './tree_embeds';
import { add_search_in_item } from './search_in_item';
import type { SearchScope } from './search_scope';
import {
	add_delete_item,
	add_open_items,
	add_rename_item,
	add_show_items,
	collect_file_menu_items,
	OPEN,
	SHOW,
} from './file_actions';
import type { MenuPanel } from './menu_panel';
import { item_tooltip, keep_menus_below, menu_tooltips } from './menu_tooltips';
import { dom_menu, dom_submenus, in_sidebar_web_view, open_submenu, record_menu, set_submenu, with_section } from './menu_submenus';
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

/** Own sections of the entry menu; OPEN and SHOW are shared with the file actions. */
const PUT = 'moc-put';
const TOP = 'moc-top';
const NEW = 'moc-new';
const CHANGE = 'moc-change';
const MOVE = 'moc-move';

/** Item that opens the note in a leaf of kind `pane`. */
function add_open_item(menu: Menu, app: App, file: TFile, title: string, icon: string, pane: PaneType | false): void {
	menu.addItem((item) =>
		item
			.setTitle(title)
			.setIcon(icon)
			.onClick(() => void app.workspace.getLeaf(pane).openFile(file)),
	);
}

/** "New" submenu of a folder: note, folder note, shortcut, embedded folder. */
function add_new_items(menu: Menu, app: App, settings: PluginSettings, entry: TreeEntry, file: TFile): void {
	menu.addItem((item) =>
		item
			.setTitle(t('menu.new_note_here'))
			.setIcon('file-plus')
			.onClick(() => void open_new_note_dialog(app, settings, false, file)),
	);
	menu.addItem((item) => {
		item_tooltip(item, t('tip.new_folder_here'));
		item
			.setTitle(t('menu.new_folder_here'))
			.setIcon('folder-plus')
			.onClick(() => void open_new_note_dialog(app, settings, true, file));
	});
	if (can_create_shortcuts(app)) {
		menu.addItem((item) => {
			item_tooltip(item, t('tip.new_shortcut_here'));
			item
				.setTitle(t('menu.new_shortcut_here'))
				.setIcon('square-arrow-out-up-right')
				.onClick(() => open_new_shortcut_dialog(app, settings, file));
		});
	}
	if (entry.kind === 'moc') add_embed_here_item(menu, app, settings, file);
}

/** "Change" submenu of a note: title, convert, color (top-level folders), trash. */
function add_change_items(
	menu: Menu,
	app: App,
	settings: PluginSettings,
	index: StructureIndex,
	entry: TreeEntry,
	file: TFile,
	parent_path: string | null,
	colors: ColorPicker,
	show_choice: ShowChoice,
): void {
	const is_folder = entry.kind === 'moc' || entry.kind === 'cycle';
	add_change_title_item(menu, app, file);
	// Embeds stay plain notes: a structure list would hide the embedded folder.
	if (entry.kind !== 'embed') {
		menu.addItem((item) => {
			item_tooltip(item, t(is_folder ? 'tip.to_note' : 'tip.to_folder'));
			item
				.setTitle(t(is_folder ? 'menu.to_note' : 'menu.to_folder'))
				.setIcon(is_folder ? 'file' : 'folder')
				.onClick(() => {
					if (is_folder) start_convert_to_note(app, settings, index, entry, parent_path);
					else void convert_to_folder(app, settings.structureKey, file);
				});
		});
	}
	// Only top-level folders carry a branch color; everything below inherits it.
	if (entry.kind === 'moc' && is_top_level(index, parent_path)) {
		add_color_item(menu, colors, show_choice);
	}
	add_trash_item(menu, app, settings, file, true);
}

/** What the menu of a tree row works on. */
export interface EntryMenuContext {
	app: App;
	settings: PluginSettings;
	index: StructureIndex;
	/** The index at the time of the call; `index` is the one the row was drawn from. */
	get_index: () => StructureIndex;
	move: MoveAction;
	clipboard: TreeClipboard;
	entry: TreeEntry;
	parent_path: string | null;
	event: MouseEvent;
	/** Expands (true) or collapses (false) the folder with all subfolders; folders only. */
	toggle_subtree: ((expand: boolean) => void) | null;
	/** Marks the row while the menu is open; returns the unmark, called when the menu closes. */
	mark: () => () => void;
	/** Limit the sidebar search to a folder ("Search in folder"). */
	search_in: (scope: SearchScope, name: string) => void;
	/** Shows the menu below the tree instead of Obsidian's menu; phones only. */
	panel: MenuPanel | null;
}

/** The context plus what outlives a menu that is drawn anew. */
interface OpenMenuContext extends EntryMenuContext {
	colors: ColorPicker;
}

/** Called after a reorder move with the new sibling order, which the index does not show yet. */
type Reopen = (order: string[]) => void;

/** What differs between Obsidian's menu and the panel when an item shows another menu. */
interface MenuHost {
	reopen: Reopen;
	show_choice: ShowChoice;
}

/** Items of the "Move" submenu. */
function add_move_items(menu: Menu, context: EntryMenuContext, file: TFile, order: readonly string[] | null, reopen: Reopen): void {
	const { move, index, clipboard, parent_path } = context;
	add_reorder_items(menu, move, index, file.path, parent_path, order, reopen);
	add_pick_items(menu, clipboard, file.path, parent_path);
	add_unfile_item(menu, move, file.path, parent_path);
	add_file_at_top_item(menu, move, index, file.path, parent_path);
}

/**
 * Items of a tree row: "Put …" items, "Open note" and "Search in folder" on top, then the submenus "New"
 * (folders), "Change", "Move", "Open" and for other files "Show" plus Obsidian's file-menu items.
 */
function fill_entry_menu(menu: Menu, context: OpenMenuContext, file: TFile, order: readonly string[] | null, host: MenuHost): void {
	const { app, settings, move, index, clipboard, entry, parent_path, toggle_subtree, search_in, colors } = context;
	const key = settings.structureKey;
	const is_folder = entry.kind === 'moc' || entry.kind === 'cycle';
	// Files other than notes (PDF, image …) have no frontmatter: no title, no folder, no trash tag.
	const is_attachment = index.notes.get(file.path)?.attachment === true;
	set_submenu(menu, NEW, t('menu.new_group'), 'plus');
	set_submenu(menu, CHANGE, t('menu.change_group'), 'pencil');
	set_submenu(menu, MOVE, t('menu.move_group'), 'arrow-up-down');
	set_submenu(menu, OPEN, t('menu.open_group'), 'file');
	set_submenu(menu, SHOW, t('menu.show_group'), 'eye');

	// "Put here" comes first and highlighted, so a picked entry is filed with one tap.
	with_section(menu, PUT, () => {
		if (entry.kind === 'moc') add_put_item(menu, move, index, clipboard, file.path);
		if (index.start !== null && is_top_level(index, parent_path)) {
			add_put_item(menu, move, index, clipboard, index.start, t('menu.put_at_top'));
		}
		// "Put below" also works on plain notes: the picked entry goes right after this row in its folder.
		if (parent_path !== null) add_put_item(menu, move, index, clipboard, parent_path, t('menu.put_below'), file.path);
	});
	// Clicks on shortcuts and embeds do not open the note, so "Open note" comes first.
	const opens_elsewhere = entry.command !== null || entry.kind === 'embed';
	// Folder notes search their branch, embeds their real folder.
	const embed_folder = entry.kind === 'embed' ? index.notes.get(file.path)?.folder : null;
	const scope: SearchScope | null = is_folder
		? { kind: 'moc', path: file.path }
		: embed_folder
			? { kind: 'folder', path: embed_folder }
			: null;
	with_section(menu, TOP, () => {
		if (opens_elsewhere) add_open_item(menu, app, file, t('menu.open_note'), 'file-input', false);
		if (scope) add_search_in_item(menu, () => search_in(scope, entry.name));
	});

	if (is_folder) with_section(menu, NEW, () => add_new_items(menu, app, settings, entry, file));
	if (is_attachment) {
		add_rename_item(menu, app, file, CHANGE);
		add_delete_item(menu, app, key, index, file, CHANGE);
	} else {
		with_section(menu, CHANGE, () =>
			add_change_items(menu, app, settings, index, entry, file, parent_path, colors, host.show_choice),
		);
	}

	with_section(menu, MOVE, () => add_move_items(menu, context, file, order, host.reopen));

	const file_items = is_attachment ? collect_file_menu_items(menu, app, file) : null;
	if (file_items) {
		add_open_items(menu, app, file, file_items.open);
		add_show_items(menu, app, file, file_items);
		for (const callback of file_items.other) menu.addItem(callback);
	} else {
		with_section(menu, OPEN, () => {
			if (toggle_subtree) {
				menu.addItem((item) =>
					item
						.setTitle(t('menu.collapse_all'))
						.setIcon('chevrons-down-up')
						.onClick(() => toggle_subtree(false)),
				);
				menu.addItem((item) =>
					item
						.setTitle(t('menu.expand_all'))
						.setIcon('chevrons-up-down')
						.onClick(() => toggle_subtree(true)),
				);
			}
			if (!opens_elsewhere) add_open_item(menu, app, file, t('menu.open'), 'file', false);
			add_open_item(menu, app, file, t('menu.open_new_tab'), 'file-plus', 'tab');
			if (Platform.isDesktopApp) add_open_item(menu, app, file, t('menu.open_new_window'), 'picture-in-picture-2', 'window');
		});
	}
}

/**
 * Obsidian's own menu. After "Move up"/"Move down" it reopens (`order` set) with its "Move"
 * submenu, so an entry moves several steps quickly; where the menu is native, submenus cannot be
 * opened by code and only the "Move" items are shown. `open_group` is the title of the submenu to open.
 */
function show_obsidian_menu(
	context: OpenMenuContext,
	file: TFile,
	order: readonly string[] | null = null,
	open_group: string | null = order ? t('menu.move_group') : null,
): void {
	const menu = dom_menu();
	const reopen: Reopen = (next) => show_obsidian_menu(context, file, next);
	const native = in_sidebar_web_view();
	// Phones show menus as a sheet or natively: those do not lie on top of each other.
	const stacks = !native && !Platform.isPhone;
	const show_choice: ShowChoice = (_title, event, fill) => {
		const at = stacks && event instanceof MouseEvent && (event.clientX || event.clientY) ? event : context.event;
		const show = () => {
			const choice = dom_menu();
			fill(choice, show);
			choice.showAtMouseEvent(at);
			if (stacks) keep_menus_below(choice);
		};
		if (!stacks) {
			show();
			return;
		}
		// Obsidian closes the whole menu on a click: show it again, then the choice on top of it.
		show_obsidian_menu(context, file, order, t('menu.change_group'));
		window.setTimeout(show, 0);
	};
	if (order && native) add_move_items(menu, context, file, order, reopen);
	else fill_entry_menu(menu, context, file, order, { reopen, show_choice });
	menu.onHide(context.mark());
	if (!native) menu_tooltips(menu);
	menu.showAtMouseEvent(context.event);
	if (native) return;
	dom_submenus(menu);
	if (open_group !== null) open_submenu(menu, open_group);
}

/** The same items in the panel below the tree; after a reorder move it stays in its "Move" group. */
function show_entry_panel(panel: MenuPanel, context: OpenMenuContext, file: TFile, order: readonly string[] | null = null): void {
	const { entry, parent_path, get_index } = context;
	const reopen: Reopen = (next) => show_entry_panel(panel, context, file, next);
	const show_choice: ShowChoice = (title, _event, fill) =>
		panel.open_group(title, (redraw) => record_menu((menu) => fill(menu, redraw)).rows());
	const recorder = record_menu((menu) => fill_entry_menu(menu, context, file, order, { reopen, show_choice }));
	panel.show({
		title: entry.name,
		rows: recorder.rows(),
		open_section: order ? MOVE : null,
		on_more: recorder.incomplete ? () => show_obsidian_menu(context, file) : null,
		on_close: context.mark(),
		is_current: () => {
			const index = get_index();
			if (parent_path === null) return index.notes.has(file.path);
			return index.children.get(parent_path)?.some((child) => child.path === file.path) ?? false;
		},
	});
}

/** Context menu for a tree row: the panel where there is one, otherwise Obsidian's menu. */
export function show_entry_menu(entry_context: EntryMenuContext): void {
	const { app, entry, index, panel } = entry_context;
	const file = file_at(app, entry.path);
	if (!file || entry.kind === 'dead') return;
	const colors = new ColorPicker(app, file, index.notes.get(file.path)?.color ?? null);
	const context: OpenMenuContext = { ...entry_context, colors };
	if (panel) {
		try {
			show_entry_panel(panel, context, file);
			return;
		} catch (error) {
			console.error('MOC Tree: showing the menu panel failed', error);
			panel.close();
		}
	}
	show_obsidian_menu(context, file);
}
