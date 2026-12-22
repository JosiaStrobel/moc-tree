/** Context menu item "Search in folder" (concept, point 11). */
import type { Menu } from 'obsidian';
import { t } from './i18n';

/** Add "Search in folder", which limits the sidebar search to this folder. */
export function add_search_in_item(menu: Menu, search_in: () => void): void {
	menu.addItem((item) => item.setTitle(t('menu.search_in')).setIcon('search').onClick(search_in));
}
