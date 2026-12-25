/** "Color" in the context menu of top-level folders: pick or remove the branch color. */
import type { App, Menu, TFile } from 'obsidian';
import { BRANCH_COLORS, type BranchColor, COLOR_KEY, color_class } from './branch_color';
import { remove_key, set_scalar } from './frontmatter_lines';
import { t } from './i18n';
import { dom_menu } from './menu_submenus';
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

/** Second menu at the same spot with one entry per color and "None"; the current choice is checked. */
function show_color_menu(app: App, file: TFile, current: BranchColor | null, event: MouseEvent): void {
	const menu = dom_menu();
	const pick = (color: BranchColor | null) => {
		if (color === current) return;
		void write_branch_color(app, file, color).catch((error: unknown) => {
			console.error('moc-tree: writing the branch color failed', error);
		});
	};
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
	menu.showAtMouseEvent(event);
}

/** Add "Color" to a top-level folder's menu; it opens the color choice at the same spot. */
export function add_color_item(menu: Menu, app: App, file: TFile, current: BranchColor | null, event: MouseEvent): void {
	menu.addItem((item) =>
		item
			.setTitle(t('menu.color'))
			.setIcon('palette')
			.onClick(() => show_color_menu(app, file, current, event)),
	);
}
