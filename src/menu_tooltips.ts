/** Short explanations of menu items: on hover with a mouse, on long press on touch devices. */
import { type Menu, type MenuItem, Platform, setTooltip } from 'obsidian';
import { LongPressLabels } from './long_press_labels';

/** Undocumented `dom` of menus and items, and the recorder's stand-in (`src/menu_model.ts`). */
interface TooltipTarget {
	dom?: HTMLElement;
	record_tooltip?: (text: string) => unknown;
}

/** Explain a menu item; without the internal element nothing happens. */
export function item_tooltip(item: MenuItem, text: string): void {
	const target = item as unknown as TooltipTarget;
	if (typeof target.record_tooltip === 'function') target.record_tooltip(text);
	else if (target.dom) setTooltip(target.dom, text, { placement: 'left' });
}

/** Show the aria-label of elements matching `selector` on long press; the click ending it does nothing. */
export function long_press_tooltips(el: HTMLElement, selector: string): void {
	const labels = new LongPressLabels(el, selector);
	// Capture phase: stop the click before it reaches the item.
	el.addEventListener(
		'click',
		(event) => {
			if (!labels.consume_click()) return;
			event.stopPropagation();
			event.preventDefault();
		},
		true,
	);
}

/** Make the item tooltips of an Obsidian menu reachable by touch. */
export function menu_tooltips(menu: Menu): void {
	const dom = (menu as unknown as TooltipTarget).dom;
	if (dom && Platform.isMobile) long_press_tooltips(dom, '.menu-item[aria-label]');
}
