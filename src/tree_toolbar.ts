import { Platform, setIcon } from 'obsidian';
import { LongPressLabels } from './long_press_labels';

/** One toolbar button. */
export interface ToolbarButton {
	icon: string;
	label: string;
	action: () => void;
}

/** Show the buttons' labels on long press; the click that ends the press does nothing. */
function add_long_press_labels(bar: HTMLElement): void {
	const labels = new LongPressLabels(bar, '.nav-action-button', 'bottom');
	bar.addEventListener(
		'click',
		(event) => {
			if (labels.consume_click()) event.stopPropagation();
		},
		true,
	);
}

/** Button row in the style of the file explorer (view header actions are hidden in sidebars); returns the row. */
export function render_toolbar(parent_el: HTMLElement, buttons: readonly ToolbarButton[]): HTMLElement {
	const bar = parent_el.createDiv({ cls: 'nav-buttons-container moc-tree-toolbar' });
	for (const button of buttons) {
		const el = bar.createDiv({ cls: 'clickable-icon nav-action-button', attr: { 'aria-label': button.label } });
		setIcon(el, button.icon);
		el.addEventListener('click', button.action);
	}
	// With a mouse, Obsidian shows the aria-label on hover.
	if (Platform.isMobile) add_long_press_labels(bar);
	return bar;
}
