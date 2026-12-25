/**
 * Menu panel at the bottom of the structure view on phones (concept, point 12): shows the entry
 * menu without covering or blocking the tree, which stays scrollable. It is a sibling below the
 * view's scroll container, so the tree gets shorter and its last rows stay reachable.
 */
import { setIcon } from 'obsidian';
import { t } from './i18n';
import type { MenuEntry, MenuRow } from './menu_model';
import { long_press_tooltips } from './menu_tooltips';

/** Marks tree rows that expand on tap; tapping them keeps the panel open. */
export const EXPANDABLE_ROW = 'moc-tree-expandable';

type MenuGroup = Extract<MenuRow, { kind: 'group' }>;

/** Content of the panel for one tree entry. */
export interface PanelContent {
	title: string;
	rows: readonly MenuRow[];
	/** Section of the group shown first; null for the top level. */
	open_section: string | null;
	/** Opens Obsidian's menu for items the panel cannot show; null if there are none. */
	on_more: (() => void) | null;
	on_close: () => void;
	/** False once the entry has left its place in the tree. */
	is_current: () => boolean;
}

/** Shows at most one entry menu below the tree. */
export class MenuPanel {
	private el: HTMLElement | null = null;
	private content: PanelContent | null = null;
	/**
	 * True after a press inside the view since the panel was shown. The release of the long press
	 * that opened it can still send a click, which must not hit whatever is there now.
	 */
	private armed = false;
	/** Open groups, outermost first; the last one is shown, none means the top level. */
	private path: readonly MenuGroup[] = [];

	/** `container` is the view's root element, a flex column holding the scroll container. */
	constructor(private readonly container: HTMLElement) {}

	/** Show `content`, replacing an open menu. */
	show(content: PanelContent): void {
		const previous = this.content;
		this.content = content;
		this.armed = false;
		this.el ??= this.create();
		const group = content.rows.find((row) => row.kind === 'group' && row.section === content.open_section);
		this.render(content, group?.kind === 'group' ? [group] : []);
		// After the new entry is marked, so the old one's unmark is recognized as outdated.
		previous?.on_close();
	}

	/**
	 * Open a group inside the shown one, e.g. the colors; for use in an item's action. `get_rows`
	 * gets a function that draws the group again, which keeps it open after a tap.
	 */
	open_group(title: string, get_rows: (redraw: () => void) => MenuRow[]): void {
		const { content, path } = this;
		if (!content) return;
		const draw = () => {
			if (this.content === content) {
				this.render(content, [...path, { kind: 'group', section: '', title, icon: '', rows: get_rows(redraw) }]);
			}
		};
		const list = () => this.el?.querySelector('.moc-tree-panel-list');
		const redraw = () => {
			const scroll_top = list()?.scrollTop ?? 0;
			draw();
			list()?.scrollTo({ top: scroll_top });
		};
		draw();
	}

	/** Close the panel; does nothing while it is closed. */
	close(): void {
		const content = this.content;
		this.el?.remove();
		this.el = null;
		this.content = null;
		content?.on_close();
	}

	/** Back gesture: from a group one level up, from the top level close. False while the panel is closed. */
	back(): boolean {
		if (!this.content) return false;
		if (this.path.length > 0) this.render(this.content, this.path.slice(0, -1));
		else this.close();
		return true;
	}

	/** Close the panel if its entry is gone; call after the tree changed. */
	revalidate(): void {
		if (this.content && !this.content.is_current()) this.close();
	}

	/** A press inside the view (capture phase): clicks count from now on. */
	on_pointerdown(): void {
		this.armed = true;
	}

	/**
	 * Click in the tree (capture phase) while the panel is open: folders expand as usual, any other
	 * row only closes the panel.
	 */
	on_tree_click(event: MouseEvent): void {
		if (!this.content) return;
		const target = event.targetNode;
		if (!target?.instanceOf(Element)) return;
		const row = target.closest('.moc-tree-row, .moc-tree-snippet');
		if (!row) return;
		const toggles = row.hasClass(EXPANDABLE_ROW) && !target.closest('.moc-tree-note-half');
		if (this.armed && toggles) return;
		event.preventDefault();
		event.stopPropagation();
		if (this.armed) this.close();
	}

	/** Empty panel element at the end of the view. */
	private create(): HTMLElement {
		const el = this.container.createDiv({ cls: 'moc-tree-panel' });
		el.addEventListener('pointerdown', () => this.on_pointerdown());
		// No text selection or browser menu on long press.
		el.addEventListener('contextmenu', (event) => event.preventDefault());
		long_press_tooltips(el, '.moc-tree-panel [aria-label]');
		return el;
	}

	/** Draw the header and the top level, or the last group of `path` with a "back" button in the header. */
	private render(content: PanelContent, path: readonly MenuGroup[]): void {
		const el = this.el;
		if (!el) return;
		el.empty();
		this.path = path;
		const group = path[path.length - 1] ?? null;
		const header = el.createDiv({ cls: 'moc-tree-panel-header' });
		if (group) {
			const back = header.createDiv({ cls: 'moc-tree-panel-back', attr: { role: 'button', 'aria-label': t('menu.back') } });
			setIcon(back.createDiv({ cls: 'moc-tree-panel-icon' }), 'chevron-left');
			back.createDiv({ cls: 'moc-tree-panel-title', text: `${group.title} · ${content.title}` });
			this.on_tap(back, () => this.render(content, path.slice(0, -1)));
		} else header.createDiv({ cls: 'moc-tree-panel-title', text: content.title });
		const close = header.createDiv({ cls: 'clickable-icon', attr: { role: 'button', 'aria-label': t('menu.close') } });
		setIcon(close, 'x');
		this.on_tap(close, () => this.close());

		const list = el.createDiv({ cls: 'moc-tree-panel-list' });
		// Items of a group are tiles in two columns, e.g. "Move up" next to "Move down".
		list.toggleClass('is-grid', group !== null);
		const rows = group?.rows ?? content.rows;
		/** Strip of the current run of groups; groups sit side by side to save height. */
		let strip: HTMLElement | null = null;
		rows.forEach((row, i) => {
			if (row.kind === 'group') {
				strip ??= list.createDiv({ cls: 'moc-tree-panel-groups' });
				this.add_group(strip, row, () => this.render(content, [...path, row]));
				return;
			}
			const after_groups = strip !== null;
			strip = null;
			if (row.kind === 'item') this.add_item(list, row.entry);
			// The strip stands out by itself and needs no lines around it.
			else if (!after_groups && rows[i + 1]?.kind !== 'group') list.createDiv({ cls: 'moc-tree-panel-separator' });
		});
		const on_more = content.on_more;
		if (!group && on_more) {
			this.on_tap(this.add_row(list, t('menu.more'), 'more-horizontal'), () => {
				this.close();
				on_more();
			});
		}
	}

	/** Tile that opens a group. */
	private add_group(strip: HTMLElement, group: MenuGroup, open: () => void): void {
		const tile = strip.createDiv({ cls: 'moc-tree-panel-group', attr: { role: 'button' } });
		setIcon(tile.createDiv({ cls: 'moc-tree-panel-icon' }), group.icon);
		tile.createDiv({ cls: 'moc-tree-panel-group-title', text: group.title });
		this.on_tap(tile, open);
	}

	/** Row for a menu item; tapping it runs the item and closes the panel. */
	private add_item(list: HTMLElement, entry: MenuEntry): void {
		const row = this.add_row(list, entry.title, entry.icon);
		row.addClasses(entry.classes);
		if (entry.tooltip !== null) row.setAttr('aria-label', entry.tooltip);
		row.toggleClass('is-warning', entry.warning);
		row.toggleClass('is-label', entry.is_label);
		row.toggleClass('is-disabled', entry.disabled);
		if (entry.checked) setIcon(row.createDiv({ cls: 'moc-tree-panel-icon' }), 'check');
		const on_click = entry.on_click;
		if (entry.disabled || entry.is_label || !on_click) return;
		this.on_tap(row, (event) => {
			const { content, path } = this;
			try {
				on_click(event);
			} finally {
				// "Move up", "Move down", "Color" and the colors draw the panel anew and stay open.
				if (this.content === content && this.path === path) this.close();
			}
		});
	}

	/** Row with icon and title. */
	private add_row(list: HTMLElement, title: string | DocumentFragment, icon: string | null): HTMLElement {
		const row = list.createDiv({ cls: 'moc-tree-panel-item', attr: { role: 'button' } });
		const icon_el = row.createDiv({ cls: 'moc-tree-panel-icon' });
		if (icon !== null) setIcon(icon_el, icon);
		const title_el = row.createDiv({ cls: 'moc-tree-panel-text' });
		// A fragment is emptied when inserted; the copy keeps it for the next drawing.
		if (typeof title === 'string') title_el.setText(title);
		else title_el.appendChild(title.cloneNode(true));
		return row;
	}

	/** Run `action` on clicks that started with a press since the panel was shown. */
	private on_tap(el: HTMLElement, action: (event: MouseEvent) => void): void {
		el.addEventListener('click', (event) => {
			if (this.armed) action(event);
		});
	}
}
