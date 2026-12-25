/** "Color" in the context menu of top-level folders: pick or remove the branch color. */
import type { App, Menu, TFile } from 'obsidian';
import { BRANCH_COLORS, type BranchColor, COLOR_KEY, color_class } from './branch_color';
import { remove_key, set_scalar } from './frontmatter_lines';
import { t } from './i18n';
import { item_tooltip } from './menu_tooltips';
import { edit_file } from './structure_actions';

/** Write `moc-color` line by line, or remove the line for null; only changed files are written. */
export async function write_branch_color(app: App, file: TFile, color: BranchColor | null): Promise<boolean> {
	return edit_file(app, file, (text) => (color === null ? remove_key(text, COLOR_KEY) : set_scalar(text, COLOR_KEY, color)));
}

/** Menu title with a colored dot in front. */
function dot_title(color: BranchColor): DocumentFragment {
	return createFragment((el) => {
		el.createSpan({ cls: `moc-tree-color-dot ${color_class(color)}` });
		el.appendText(t(`color.${color}`));
	});
}

/** One entry per color and "None"; the current choice is checked. */
function add_colors(menu: Menu, current: BranchColor | null, pick: (color: BranchColor | null) => void): void {
	for (const color of BRANCH_COLORS) {
		menu.addItem((item) => item.setTitle(dot_title(color)).setChecked(color === current).onClick(() => pick(color)));
	}
	menu.addSeparator();
	menu.addItem((item) =>
		item
			.setTitle(t('color.none'))
			.setIcon('circle-off')
			.setChecked(current === null)
			.onClick(() => pick(null)),
	);
}

/**
 * Shows a second menu with the items `fill` adds after a click (`event`) on an item. An item's
 * action can call `redraw` to keep that menu open with its items filled in anew.
 */
export type ShowChoice = (
	title: string,
	event: MouseEvent | KeyboardEvent,
	fill: (menu: Menu, redraw: () => void) => void,
) => void;

/**
 * Color of one top-level folder while its menu is in use, also when the menu is drawn anew: the
 * index shows a new color only after the note was read again.
 */
export class ColorPicker {
	/** Last write; quick picks are written one after another, so the last one wins. */
	private writing: Promise<unknown> = Promise.resolve();

	constructor(
		private readonly app: App,
		private readonly file: TFile,
		public selected: BranchColor | null,
	) {}

	/** Select a color and write it; a failed write takes the selection back. */
	async pick(color: BranchColor | null): Promise<void> {
		const previous = this.selected;
		if (color === previous) return;
		this.selected = color;
		let written = false;
		try {
			const write = this.writing.then(() => write_branch_color(this.app, this.file, color));
			this.writing = write.catch(() => undefined);
			written = await write;
		} catch (error) {
			console.error('moc-tree: writing the branch color failed', error);
		}
		if (!written && this.selected === color) this.selected = previous;
	}
}

/**
 * Add "Color" to a top-level folder's menu; it opens the color choice, which stays open after a
 * pick so several colors can be tried.
 */
export function add_color_item(menu: Menu, colors: ColorPicker, show_choice: ShowChoice): void {
	menu.addItem((item) => {
		item_tooltip(item, t('tip.color'));
		item
			.setTitle(t('menu.color'))
			.setIcon('palette')
			.onClick((event) =>
				show_choice(t('menu.color'), event, (choice, redraw) =>
					add_colors(choice, colors.selected, (color) => {
						void colors.pick(color);
						redraw();
					}),
				),
			);
	});
}
