/**
 * Submenus for sections of a menu via Obsidian's undocumented `Menu.setSectionSubmenu`. Without it
 * the menu stays flat; Obsidian then separates the sections by lines.
 */
import type { Menu, MenuItem } from 'obsidian';

/** Undocumented parts of Menu and MenuItem (Obsidian 1.15.1); every use has a fallback. */
interface MenuInternals {
	setSectionSubmenu?: (section: string, config: { title: string; icon: string }) => unknown;
	openSubmenu?: (item: unknown) => unknown;
	items?: unknown[];
}
interface MenuItemInternals {
	dom?: HTMLElement;
	titleEl?: HTMLElement;
	submenu?: unknown;
	openSubmenu?: () => unknown;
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
		if (typeof item.openSubmenu === 'function') item.openSubmenu();
		else if (typeof internals.openSubmenu === 'function') internals.openSubmenu.call(menu, item);
		else item.dom?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
	} catch (error) {
		console.error('MOC Tree: reopening the submenu failed', error);
	}
}
