/** Recognizes the items Obsidian itself adds to the file menu, by icon and section (titles depend on the language). */

/** Where an item of the file menu goes in the sidebar's menus; "hidden" items are left out. */
export type FileItemKind = 'hidden' | 'reveal' | 'system' | 'copy' | 'other';

/** Left out in every section: "Move file to", "Bookmark" and "Open in new window". */
const HIDDEN_ICONS = new Set(['folder-tree', 'bookmark', 'picture-in-picture-2']);
/**
 * Core items since Obsidian 1.16 that the sidebar offers itself, as "section/icon", so items of
 * other plugins with the same icon stay: "Open", "Open in new tab", "Rename" and "Delete".
 */
const HIDDEN_ITEMS = new Set(['open/file', 'open/file-plus', 'action/edit-3', 'danger/trash-2']);
/** Section of the file name Obsidian 1.16 shows on top of phone menus. */
const TITLE_SECTION = 'title';
/** Sections of "Reveal file in navigation": "view" since Obsidian 1.16, "system" before. */
const REVEAL_SECTIONS = new Set(['view', 'system']);

/** Sort a file-menu item by its icon (without "lucide-") and section. */
export function file_item_kind(icon: string | null, section: string | null): FileItemKind {
	if (section === TITLE_SECTION) return 'hidden';
	if (icon !== null && (HIDDEN_ICONS.has(icon) || HIDDEN_ITEMS.has(`${section}/${icon}`))) return 'hidden';
	if (section === 'info.copy') return 'copy';
	if (icon === 'folder-open' && section !== null && REVEAL_SECTIONS.has(section)) return 'reveal';
	if (icon === 'arrow-up-right' && section === 'system') return 'system';
	return 'other';
}
