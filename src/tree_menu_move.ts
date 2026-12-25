import type { Menu } from 'obsidian';
import { t } from './i18n';
import { add_item_class } from './menu_submenus';
import { item_tooltip } from './menu_tooltips';
import { is_trashed, type StructureIndex } from './structure_index';
import type { MoveAction } from './structure_moves';
import { put_request, type TreeClipboard } from './tree_clipboard';

/** "Remove from folder"; only for entries inside a folder. */
export function add_unfile_item(
	menu: Menu,
	move: MoveAction,
	path: string,
	parent: string | null,
): void {
	if (parent === null) return;
	menu.addItem((item) => {
		item_tooltip(item, t('tip.unfile'));
		item
			.setTitle(t('menu.unfile'))
			.setIcon('folder-minus')
			.onClick(() => void move({ path, from: parent, to: null, anchor: null, copy: false }));
	});
}

/**
 * "Move up" and "Move down"; only for entries inside a folder. `order` overrides the sibling order
 * of the (possibly stale) index; `on_moved` gets the new order right after a move is queued.
 */
export function add_reorder_items(
	menu: Menu,
	move: MoveAction,
	index: StructureIndex,
	path: string,
	parent: string | null,
	order: readonly string[] | null = null,
	on_moved: ((order: string[]) => void) | null = null,
): void {
	if (parent === null) return;
	const siblings =
		order ??
		(index.children.get(parent) ?? []).flatMap((child) =>
			child.path === null || is_trashed(index, child.path) ? [] : [child.path],
		);
	const position = siblings.indexOf(path);
	const reorder = (neighbor: number, after: boolean) => {
		const anchor = siblings[neighbor];
		if (anchor === undefined) return;
		void move({ path, from: parent, to: parent, anchor: { path: anchor, after }, copy: false });
		const next = [...siblings];
		next[neighbor] = path;
		next[position] = anchor;
		on_moved?.(next);
	};
	menu.addItem((item) =>
		item
			.setTitle(t('menu.move_up'))
			.setIcon('arrow-up')
			.setDisabled(position <= 0)
			.onClick(() => reorder(position - 1, false)),
	);
	menu.addItem((item) =>
		item
			.setTitle(t('menu.move_down'))
			.setIcon('arrow-down')
			.setDisabled(position < 0 || position >= siblings.length - 1)
			.onClick(() => reorder(position + 1, true)),
	);
}

/** "Move" and "Also file in": pick the entry; the target folder's menu then offers "Put here". */
export function add_pick_items(menu: Menu, clipboard: TreeClipboard, path: string, parent: string | null): void {
	menu.addItem((item) => {
		item_tooltip(item, t('tip.move_to'));
		item
			.setTitle(t('menu.move_to'))
			.setIcon('folder-input')
			.onClick(() => clipboard.set({ path, from: parent, copy: false }));
	});
	if (parent === null) return;
	menu.addItem((item) => {
		item_tooltip(item, t('tip.also_file_in'));
		item
			.setTitle(t('menu.also_file_in'))
			.setIcon('copy-plus')
			.onClick(() => clipboard.set({ path, from: parent, copy: true }));
	});
}

/**
 * "Put here" for the picked entry, into folder `to` (null = orphans); disabled where it cannot go.
 * With `below`, right after that entry of `to` ("Put below"). Adds nothing and returns false while
 * no entry is picked. `title` replaces the item text.
 */
export function add_put_item(
	menu: Menu,
	move: MoveAction,
	index: StructureIndex,
	clipboard: TreeClipboard,
	to: string | null,
	title = t('menu.put_here'),
	below: string | null = null,
): boolean {
	const pending = clipboard.pending;
	if (!pending) return false;
	const request = put_request(index, pending, to, below);
	const tip =
		below !== null ? t('tip.put_below') : to === null ? null : to === index.start ? t('tip.put_at_top') : t('tip.put_here');
	menu.addItem((item) => {
		// Accent on the whole item (icon too); fallback without the internal dom: only the title.
		add_item_class(item, 'moc-tree-menu-accent-item');
		if (tip !== null) item_tooltip(item, tip);
		item
			.setTitle(createFragment((el) => el.createSpan({ cls: 'moc-tree-menu-accent', text: title })))
			.setIcon(below === null ? 'clipboard-paste' : 'arrow-down-to-line')
			.setDisabled(request === null)
			.onClick(() => {
				if (!request) return;
				clipboard.set(null);
				void move(request);
			});
	});
	return true;
}

/** True for rows on the top level of the sidebar: directly in the start MOC or without parent. */
export function is_top_level(index: StructureIndex, parent: string | null): boolean {
	return parent === null || parent === index.start;
}

/** "Add to top level": append an entry without parent (other root or orphan) to the start MOC. */
export function add_file_at_top_item(
	menu: Menu,
	move: MoveAction,
	index: StructureIndex,
	path: string,
	parent: string | null,
): void {
	const start = index.start;
	if (start === null || parent !== null || path === start || is_trashed(index, path)) return;
	menu.addItem((item) => {
		item_tooltip(item, t('tip.file_at_top'));
		item
			.setTitle(t('menu.file_at_top'))
			.setIcon('arrow-up-to-line')
			.onClick(() => void move({ path, from: null, to: start, anchor: null, copy: false }));
	});
}
