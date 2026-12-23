/**
 * File actions in the sidebar menus: "Open" and "Show" submenus, rename, delete, and the items of
 * Obsidian's file menu (other plugins, e.g. "Transcribe" of Marked Transcript).
 */
import { type App, type Menu, type MenuItem, type PaneType, Platform, type TFile } from 'obsidian';
import { ChoiceModal } from './choice_modal';
import { t } from './i18n';
import { set_submenu } from './menu_submenus';
import { RenameFileModal } from './rename_file_modal';
import type { StructureIndex } from './structure_index';
import { delete_note } from './trash_actions';

/** `source` of the file-menu event triggered by this plugin's sidebar. */
export const FILE_MENU_SOURCE = 'moc-tree';

/** Menu sections (Obsidian's names, so the order fits its own items); "open" and "system" become submenus. */
export const OPEN = 'open';
export const SHOW = 'system';

/**
 * Core file-menu items by icon (Obsidian 1.15.1; titles depend on the language): left out are
 * "Move file to", "Bookmark" and "Open in new window" (replaced by an own item in the right order).
 */
const HIDDEN_ICONS = new Set(['folder-tree', 'bookmark', 'picture-in-picture-2']);
/** Icon of "Open in default app" (first) and "Show in system explorer" (desktop, second). */
const SYSTEM_ICON = 'arrow-up-right';
/** Icon of the core "Reveal file in navigation" (section "system"). */
const REVEAL_ICON = 'folder-open';
/** Section of the core "Copy path" items. */
const COPY_SECTION = 'info.copy';

/** Undocumented API (Obsidian 1.15.1); without it the own "Reveal file in navigation" is left out. */
interface FileExplorerPlugin {
	revealInFolder?: (file: TFile) => unknown;
}
interface AppInternals {
	internalPlugins?: { getEnabledPluginById?: (id: string) => FileExplorerPlugin | null };
}

type ItemCallback = (item: MenuItem) => unknown;

/** Icon and section a menu item callback sets, found by running it on a stand-in that accepts any call. */
function probe(callback: ItemCallback): { icon: string | null; section: string | null } {
	const found: { icon: string | null; section: string | null } = { icon: null, section: null };
	const record = (key: 'icon' | 'section') => (value: unknown) => {
		if (typeof value === 'string') found[key] = value;
		return stand_in;
	};
	const stand_in: unknown = new Proxy(() => undefined, {
		get: (_target, name) => (name === 'setIcon' ? record('icon') : name === 'setSection' ? record('section') : stand_in),
		apply: () => stand_in,
	});
	try {
		callback(stand_in as MenuItem);
	} catch {
		// Unknown item: keep it as it is.
	}
	return { icon: found.icon?.replace(/^lucide-/, '') ?? null, section: found.section };
}

/** Items Obsidian and other plugins add to the file menu, sorted into the sidebar's groups. */
export interface FileMenuItems {
	reveal: ItemCallback[];
	open: ItemCallback[];
	show: ItemCallback[];
	copy: ItemCallback[];
	other: ItemCallback[];
}

/** Collect the file-menu items without adding them; uses only the public `addItem`. */
export function collect_file_menu_items(menu: Menu, app: App, file: TFile): FileMenuItems {
	const items: FileMenuItems = { reveal: [], open: [], show: [], copy: [], other: [] };
	let system_seen = 0;
	const add_item = menu.addItem.bind(menu);
	menu.addItem = (callback) => {
		const { icon, section } = probe(callback);
		if (icon !== null && HIDDEN_ICONS.has(icon)) return menu;
		if (icon === REVEAL_ICON && section === SHOW) items.reveal.push(callback);
		else if (icon === SYSTEM_ICON && section === SHOW) (system_seen++ === 0 ? items.open : items.show).push(callback);
		else if (section === COPY_SECTION) items.copy.push(callback);
		else items.other.push(callback);
		return menu;
	};
	try {
		app.workspace.trigger('file-menu', menu, file, FILE_MENU_SOURCE);
	} finally {
		menu.addItem = add_item;
	}
	return items;
}

/** Add an item of another source into `section`. */
export function add_in_section(menu: Menu, section: string, callback: ItemCallback): void {
	menu.addItem((item) => {
		callback(item);
		item.setSection(section);
	});
}

/**
 * Ask before deleting; the file is removed from all folder lists and goes where Obsidian's
 * "Deleted files" setting says.
 */
function confirm_delete(app: App, key: string, index: StructureIndex, file: TFile): void {
	new ChoiceModal(app, t('modal.delete_file.title'), t('modal.delete.desc', { name: file.name }), [
		{ label: t('modal.delete.confirm'), destructive: true, action: () => void delete_note(app, key, index, file, null) },
	]).open();
}

/** Open items: here, new tab, new window (desktop), then the default app (from Obsidian). */
export function add_open_items(menu: Menu, app: App, file: TFile, others: readonly ItemCallback[], section = OPEN): void {
	const open = (title: string, icon: string, pane: PaneType | false) =>
		menu.addItem((item) =>
			item
				.setSection(section)
				.setTitle(title)
				.setIcon(icon)
				.onClick(() => void app.workspace.getLeaf(pane).openFile(file)),
		);
	open(t('menu.open'), 'file', false);
	open(t('menu.open_new_tab'), 'file-plus', 'tab');
	if (Platform.isDesktopApp) open(t('menu.open_new_window'), 'picture-in-picture-2', 'window');
	for (const callback of others) add_in_section(menu, section, callback);
}

/**
 * Show items (section "system"): reveal in the file explorer, system explorer and copy path (from Obsidian). An own
 * "Reveal file in navigation" only if Obsidian does not add one.
 */
export function add_show_items(menu: Menu, app: App, file: TFile, items: FileMenuItems): void {
	const explorer = (app as unknown as AppInternals).internalPlugins?.getEnabledPluginById?.('file-explorer');
	const reveal = explorer?.revealInFolder;
	if (items.reveal.length === 0 && explorer && typeof reveal === 'function') {
		menu.addItem((item) =>
			item
				.setSection(SHOW)
				.setTitle(t('menu.reveal_in_navigation'))
				.setIcon('folder-open')
				.onClick(() => reveal.call(explorer, file)),
		);
	}
	for (const callback of [...items.reveal, ...items.show, ...items.copy]) add_in_section(menu, SHOW, callback);
}

/** "Rename" (own dialog; Obsidian updates the links). */
export function add_rename_item(menu: Menu, app: App, file: TFile, section: string): void {
	menu.addItem((item) =>
		item
			.setSection(section)
			.setTitle(t('menu.rename'))
			.setIcon('pencil')
			.onClick(() => new RenameFileModal(app, file).open()),
	);
}

/** "Delete" with confirmation; also removes the file from all folder lists. */
export function add_delete_item(menu: Menu, app: App, key: string, index: StructureIndex, file: TFile, section: string): void {
	menu.addItem((item) =>
		item
			.setSection(section)
			.setTitle(t('menu.delete'))
			.setIcon('trash-2')
			.setWarning(true)
			.onClick(() => confirm_delete(app, key, index, file)),
	);
}

/**
 * Add the file actions to a file's context menu: "Open" and "Show" submenus, "Rename", "Delete",
 * and the remaining file-menu items of Obsidian and other plugins.
 */
export function add_file_actions(menu: Menu, app: App, file: TFile, key: string, index: StructureIndex): void {
	const items = collect_file_menu_items(menu, app, file);
	set_submenu(menu, OPEN, t('menu.open_group'), 'file');
	set_submenu(menu, SHOW, t('menu.show_group'), 'eye');
	add_open_items(menu, app, file, items.open);
	add_show_items(menu, app, file, items);
	add_rename_item(menu, app, file, 'action');
	for (const callback of items.other) menu.addItem(callback);
	add_delete_item(menu, app, key, index, file, 'danger');
}
