/**
 * Menu items as plain data, for the menu panel on phones (concept, point 12). The callbacks written
 * for Obsidian's `Menu.addItem` run on a stand-in that records what they set, so every item is
 * described only once. No access to Obsidian at runtime.
 */
import type { MenuItem } from 'obsidian';

export type ItemCallback = (item: MenuItem) => unknown;
type ClickHandler = (event: MouseEvent | KeyboardEvent) => unknown;

/** What a menu item callback has set on its item. */
export interface MenuEntry {
	title: string | DocumentFragment;
	icon: string | null;
	/** Empty for items without a section, as in Obsidian. */
	section: string;
	checked: boolean;
	disabled: boolean;
	warning: boolean;
	is_label: boolean;
	/** Classes added to the item's element. */
	classes: string[];
	/** Explanation shown on long press. */
	tooltip: string | null;
	on_click: ClickHandler | null;
}

/** Title and icon of a section shown as a group (submenu). */
export interface GroupConfig {
	title: string;
	icon: string;
}

/** One line of the panel; the rows of a group replace the panel's content when it is opened. */
export type MenuRow =
	| { kind: 'item'; entry: MenuEntry }
	| { kind: 'separator' }
	| { kind: 'group'; section: string; title: string; icon: string; rows: MenuRow[] };

/** Accepts any property access and call, so a callback using unknown parts still runs to its end. */
const ACCEPT_ALL: unknown = new Proxy(() => undefined, {
	get: (_target, name) => (typeof name === 'symbol' || name === 'then' ? undefined : ACCEPT_ALL),
	apply: () => ACCEPT_ALL,
});

/** `target`, reporting access to anything it does not have (e.g. `setSubmenu`) to `on_unknown`. */
function with_unknown<T extends object>(target: T, on_unknown: () => void): T {
	return new Proxy(target, {
		get: (object, name, receiver): unknown => {
			if (Reflect.has(object, name)) return Reflect.get(object, name, receiver);
			// "then" is read when an async callback returns the item.
			if (typeof name === 'symbol' || name === 'then') return undefined;
			on_unknown();
			return ACCEPT_ALL;
		},
	});
}

/**
 * Run `callback` on a stand-in and return the item it describes; null if the item cannot be shown
 * from the recorded data (unknown methods such as a submenu, no title, or an error).
 */
export function record_menu_item(callback: ItemCallback): MenuEntry | null {
	const entry: MenuEntry = {
		title: '',
		icon: null,
		section: '',
		checked: false,
		disabled: false,
		warning: false,
		is_label: false,
		classes: [],
		tooltip: null,
		on_click: null,
	};
	let supported = true;
	const on_unknown = () => {
		supported = false;
	};
	/** Chainable setter that stores its argument. */
	const setter =
		<T>(store: (value: T) => void) =>
		(value: T): unknown => {
			store(value);
			return item;
		};
	const item: unknown = with_unknown(
		{
			setTitle: setter<string | DocumentFragment>((value) => (entry.title = value)),
			setIcon: setter<string | null>((value) => (entry.icon = value)),
			setSection: setter<string>((value) => (entry.section = value)),
			setChecked: setter<boolean | null>((value) => (entry.checked = value === true)),
			setDisabled: setter<boolean>((value) => (entry.disabled = value)),
			setWarning: setter<boolean>((value) => (entry.warning = value)),
			setIsLabel: setter<boolean>((value) => (entry.is_label = value)),
			onClick: setter<ClickHandler>((value) => (entry.on_click = value)),
			// Not part of MenuItem: called by `item_tooltip`.
			record_tooltip: setter<string>((value) => (entry.tooltip = value)),
			// Undocumented `MenuItem.dom`: only adding classes is supported.
			dom: with_unknown({ addClass: (...names: string[]) => void entry.classes.push(...names) }, on_unknown),
		},
		on_unknown,
	);
	try {
		callback(item as MenuItem);
	} catch {
		return null;
	}
	return supported && entry.title !== '' ? entry : null;
}

/** Collects the items of one menu and sorts them into rows. */
export class MenuRecorder {
	private readonly parts: (MenuEntry | 'separator')[] = [];
	private readonly groups = new Map<string, GroupConfig>();
	/** True if an item could not be recorded: the panel then offers Obsidian's menu under "More". */
	incomplete = false;

	/** Counterpart of `Menu.addItem`. */
	add_item(callback: ItemCallback): void {
		const entry = record_menu_item(callback);
		if (entry) this.parts.push(entry);
		else this.incomplete = true;
	}

	/** Counterpart of `Menu.addSeparator`; the line belongs to the items without a section. */
	add_separator(): void {
		this.parts.push('separator');
	}

	/** Show the items of `section` as a group. */
	set_group(section: string, config: GroupConfig): void {
		this.groups.set(section, config);
	}

	/**
	 * Rows in the order in which the sections first appear. Lines separate sections, except between
	 * two groups; empty groups are left out.
	 */
	rows(): MenuRow[] {
		const sections = new Map<string, MenuRow[]>();
		for (const part of this.parts) {
			const section = part === 'separator' ? '' : part.section;
			const rows = sections.get(section) ?? [];
			rows.push(part === 'separator' ? { kind: 'separator' } : { kind: 'item', entry: part });
			sections.set(section, rows);
		}
		const result: MenuRow[] = [];
		for (const [section, rows] of sections) {
			const config = this.groups.get(section);
			if (!config) {
				result.push({ kind: 'separator' }, ...rows, { kind: 'separator' });
				continue;
			}
			const group_rows = tidy_separators(rows);
			if (group_rows.length > 0) result.push({ kind: 'group', section, ...config, rows: group_rows });
		}
		return tidy_separators(result);
	}
}

/** Drop separators at the start, at the end and next to each other. */
function tidy_separators(rows: readonly MenuRow[]): MenuRow[] {
	const kept = rows.filter((row, i) => row.kind !== 'separator' || (i > 0 && rows[i - 1]?.kind !== 'separator'));
	if (kept[kept.length - 1]?.kind === 'separator') kept.pop();
	return kept;
}
