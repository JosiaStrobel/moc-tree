/** Keep a tree row visible between the sticky header and the menu panel. */

/** Vertical extent on the screen, in px. */
export interface Extent {
	top: number;
	bottom: number;
}

/**
 * Distance to scroll (px, positive = down) so that `row` and `margin` px around it lie inside
 * `area`; 0 if they already do. Where both ends do not fit, the upper one wins.
 */
export function scroll_delta(row: Extent, area: Extent, margin: number): number {
	const above = row.top - margin - area.top;
	const below = row.bottom + margin - area.bottom;
	if (above < 0) return above;
	return below > 0 ? Math.min(below, above) : 0;
}

/**
 * Scroll `scroll_el` just far enough to show `row` and its neighbors. `scrollIntoView` would leave
 * the row behind the sticky `header`.
 */
export function keep_row_visible(scroll_el: HTMLElement, header: HTMLElement, row: HTMLElement): void {
	const rect = row.getBoundingClientRect();
	const area = { top: header.getBoundingClientRect().bottom, bottom: scroll_el.getBoundingClientRect().bottom };
	const delta = scroll_delta(rect, area, rect.height);
	if (delta !== 0) scroll_el.scrollTop += delta;
}

/** Position of a row's item among its siblings; -1 if it is not in the tree. */
export function sibling_position(row: HTMLElement | null): number {
	const item = row?.isConnected ? row.closest('.tree-item') : null;
	return item?.parentElement ? Array.from(item.parentElement.children).indexOf(item) : -1;
}
