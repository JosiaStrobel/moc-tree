import type { App, Menu } from 'obsidian';
import { t } from './i18n';
import { add_item_class } from './menu_submenus';
import { is_trashed, type StructureIndex } from './structure_index';
import { move_entry, type MoveRequest } from './structure_moves';
import { put_request, type TreeClipboard } from './tree_clipboard';

/** Bound move for one entry taken from `parent`. */
function mover(app: App, key: string, index: StructureIndex, path: string, parent: string | null) {
	return (request: Omit<MoveRequest, 'path' | 'from'>) =>
		void move_entry(app, key, index, { path, from: parent, ...request });
}

/** "Remove from folder"; only for entries inside a folder. */
export function add_unfile_item(
	menu: Menu,
	app: App,
	key: string,
	index: StructureIndex,
	path: string,
	parent: string | null,
): void {
	if (parent === null) return;
	const move = mover(app, key, index, path, parent);
	menu.addItem((item) =>
		item
			.setTitle(t('menu.unfile'))
			.setIcon('folder-minus')
			.onClick(() => move({ to: null, anchor: null, copy: false })),
	);
}

/** Reorder moves run one after another, so quick taps build on the file state of the previous move. */
let reorder_queue: Promise<void> = Promise.resolve();

/**
 * "Move up" and "Move down"; only for entries inside a folder. `order` overrides the sibling order
 * of the (possibly stale) index; `on_moved` gets the new order right after a move is queued.
 */
export function add_reorder_items(
	menu: Menu,
	app: App,
	key: string,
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
		const request = { path, from: parent, to: parent, anchor: { path: anchor, after }, copy: false };
		reorder_queue = reorder_queue
			.then(() => move_entry(app, key, index, request))
			.catch((error) => console.error('MOC Tree: reorder failed', error));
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
	menu.addItem((item) =>
		item
			.setTitle(t('menu.move_to'))
			.setIcon('folder-input')
			.onClick(() => clipboard.set({ path, from: parent, copy: false })),
	);
	if (parent === null) return;
	menu.addItem((item) =>
		item
			.setTitle(t('menu.also_file_in'))
			.setIcon('copy-plus')
			.onClick(() => clipboard.set({ path, from: parent, copy: true })),
	);
}

/**
 * "Put here" for the picked entry, into folder `to` (null = orphans); disabled where it cannot go.
 * With `below`, right after that entry of `to` ("Put below"). Adds nothing and returns false while
 * no entry is picked. `title` replaces the item text.
 */
export function add_put_item(
	menu: Menu,
	app: App,
	key: string,
	index: StructureIndex,
	clipboard: TreeClipboard,
	to: string | null,
	title = t('menu.put_here'),
	below: string | null = null,
): boolean {
	const pending = clipboard.pending;
	if (!pending) return false;
	const request = put_request(index, pending, to, below);
	menu.addItem((item) => {
		// Accent on the whole item (icon too); fallback without the internal dom: only the title.
		add_item_class(item, 'moc-tree-menu-accent-item');
		item
			.setTitle(createFragment((el) => el.createSpan({ cls: 'moc-tree-menu-accent', text: title })))
			.setIcon(below === null ? 'clipboard-paste' : 'arrow-down-to-line')
			.setDisabled(request === null)
			.onClick(() => {
				if (!request) return;
				clipboard.set(null);
				void move_entry(app, key, index, request);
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
	app: App,
	key: string,
	index: StructureIndex,
	path: string,
	parent: string | null,
): void {
	const start = index.start;
	if (start === null || parent !== null || path === start || is_trashed(index, path)) return;
	menu.addItem((item) =>
		item
			.setTitle(t('menu.file_at_top'))
			.setIcon('arrow-up-to-line')
			.onClick(() => void move_entry(app, key, index, { path, from: null, to: start, anchor: null, copy: false })),
	);
}
