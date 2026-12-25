/**
 * Submenus for sections of a menu via Obsidian's undocumented `Menu.setSectionSubmenu`. Without it
 * the menu stays flat; Obsidian then separates the sections by lines.
 */
import { Menu, type MenuItem, Platform } from 'obsidian';
import { type GroupConfig, MenuRecorder } from './menu_model';
import { menu_tooltips } from './menu_tooltips';

/** Undocumented parts of Menu and MenuItem (Obsidian 1.16.2); every use has a fallback. */
interface MenuInternals {
	setSectionSubmenu?: (section: string, config: GroupConfig) => unknown;
	openSubmenu?: (item: unknown) => unknown;
	items?: unknown[];
}
interface MenuItemInternals {
	dom?: HTMLElement;
	titleEl?: HTMLElement;
	submenu?: Menu;
	openSubmenu?: () => unknown;
	handleEvent?: (event: MouseEvent) => unknown;
}

/**
 * True while the active window is a phone sidebar with "Native interface" on (Obsidian 1.16): it
 * is a web view of its own (undocumented body class). A DOM menu there makes Obsidian close the
 * sidebar and show the menu over the note.
 */
export function in_sidebar_web_view(): boolean {
	return activeDocument.body.hasClass('is-sidebar-web-view');
}

/**
 * New menu drawn by Obsidian's own DOM where possible. A native menu (macOS, phones) ignores item
 * elements: no accent color, no colored dots, no submenu opened by code. Phone sidebars with
 * "Native interface" have to use it nevertheless, see `in_sidebar_web_view`.
 */
export function dom_menu(): Menu {
	const menu = new Menu();
	return in_sidebar_web_view() ? menu : menu.setUseNativeMenu(false);
}

/**
 * Collect what `fill` adds to a menu instead of showing it. `fill` gets a real menu that is never
 * shown, because the file-menu event hands it to other plugins.
 */
export function record_menu(fill: (menu: Menu) => void): MenuRecorder {
	const recorder = new MenuRecorder();
	const menu = new Menu();
	menu.addItem = (callback) => {
		recorder.add_item(callback);
		return menu;
	};
	menu.addSeparator = () => {
		recorder.add_separator();
		return menu;
	};
	(menu as unknown as MenuInternals).setSectionSubmenu = (section, config) => recorder.set_group(section, config);
	fill(menu);
	return recorder;
}

/**
 * Draw the submenus of a shown `dom_menu` in the DOM too, with tooltips on long press; they do not
 * inherit it from their menu.
 * Section submenus exist only once the menu is shown.
 */
export function dom_submenus(menu: Menu): void {
	for (const item of (menu as unknown as MenuInternals).items ?? []) {
		const { submenu } = item as MenuItemInternals;
		if (!submenu) continue;
		submenu.setUseNativeMenu(false);
		menu_tooltips(submenu);
		dom_submenus(submenu);
	}
}

/** Add `cls` to the element of `item` (undocumented `MenuItem.dom`); without it nothing happens. */
export function add_item_class(item: MenuItem, cls: string): void {
	(item as unknown as MenuItemInternals).dom?.addClass(cls);
}

/** Show the items of `section` as a submenu titled `title`. */
export function set_submenu(menu: Menu, section: string, title: string, icon: string): void {
	const internals = menu as unknown as MenuInternals;
	if (typeof internals.setSectionSubmenu === 'function') internals.setSectionSubmenu.call(menu, section, { title, icon });
}

/** Run `add` so that every item it adds lands in `section`. */
export function with_section(menu: Menu, section: string, add: () => void): void {
	const add_item = menu.addItem.bind(menu);
	menu.addItem = (callback) =>
		add_item((item) => {
			callback(item);
			item.setSection(section);
		});
	try {
		add();
	} finally {
		menu.addItem = add_item;
	}
}

/** Open the submenu titled `title` of a shown menu; does nothing where the internals are missing. */
export function open_submenu(menu: Menu, title: string): void {
	const internals = menu as unknown as MenuInternals;
	const item = (internals.items ?? []).find((candidate) => {
		const parts = candidate as MenuItemInternals;
		return parts.submenu && (parts.titleEl ?? parts.dom)?.textContent?.trim() === title;
	}) as MenuItemInternals | undefined;
	if (!item) return;
	try {
		// Phones show menus as a sheet: there a tap swaps the submenu in, with a way back.
		if (Platform.isPhone && typeof item.handleEvent === 'function') item.handleEvent(new MouseEvent('click'));
		else if (typeof item.openSubmenu === 'function') item.openSubmenu();
		else if (typeof internals.openSubmenu === 'function') internals.openSubmenu.call(menu, item);
		else item.dom?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
	} catch (error) {
		console.error('MOC Tree: reopening the submenu failed', error);
	}
}
