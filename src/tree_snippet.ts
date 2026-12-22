/**
 * Field under a tree row showing where the search terms occur in the note text. Opens on mouse
 * hover and stays while the mouse is on the row or the field (to read or select it), or pinned by
 * tapping the text marker (touch and pen have no hover); one at a time. Clicking the field opens
 * the note at the hit, unless text was selected in it.
 */
import type { TextSnippet } from './text_search';

/** The open snippet field and the row it belongs to. */
interface OpenSnippet {
	row: HTMLElement;
	el: HTMLElement;
	pinned: boolean;
}

/** Shows at most one snippet field in the tree. */
export class TreeSnippet {
	private open: OpenSnippet | null = null;

	/** Show the snippet under the row; a pinned field stays until closed or tapped elsewhere. */
	show(row: HTMLElement, snippet: TextSnippet | null, pinned: boolean, on_open: (event: MouseEvent) => void): void {
		if (this.open?.row === row) {
			this.open.pinned ||= pinned;
			return;
		}
		this.close();
		if (!snippet) return;
		const el = createDiv({ cls: 'moc-tree-snippet' });
		if (row.dataset.depth) el.dataset.depth = row.dataset.depth;
		if (snippet.cut_start) el.appendText('… ');
		let at = 0;
		for (const [start, end] of snippet.marks) {
			el.appendText(snippet.text.slice(at, start));
			el.createEl('mark', { text: snippet.text.slice(start, end) });
			at = end;
		}
		el.appendText(snippet.text.slice(at));
		if (snippet.cut_end) el.appendText(' …');
		row.insertAdjacentElement('afterend', el);
		el.addEventListener('click', (event) => {
			const selection = activeWindow.getSelection();
			if (selection && !selection.isCollapsed && el.contains(selection.anchorNode)) return;
			on_open(event);
		});
		el.addEventListener('pointerleave', (event) => {
			if (event.pointerType === 'mouse') this.hover_end(row, event.relatedTarget);
		});
		this.open = { row, el, pinned };
	}

	/**
	 * The mouse left the row or the field: close unless pinned or the mouse moved on to the
	 * other of the two (`next` is the element it entered).
	 */
	hover_end(row: HTMLElement, next: EventTarget | null): void {
		const open = this.open;
		if (open?.row !== row || open.pinned) return;
		if (next instanceof Node && (open.el.contains(next) || row.contains(next))) return;
		this.close();
	}

	/** Pin the field of the row, or close it if already pinned. */
	toggle(row: HTMLElement, snippet: () => TextSnippet | null, on_open: (event: MouseEvent) => void): void {
		if (this.open?.row === row && this.open.pinned) this.close();
		else this.show(row, snippet(), true, on_open);
	}

	/** Close the field after a tap outside it and outside its row. */
	close_unless_inside(target: EventTarget | null): void {
		if (!this.open || !(target instanceof Node)) return;
		if (this.open.el.contains(target) || this.open.row.contains(target)) return;
		this.close();
	}

	/** Close the open field (also when the tree is redrawn). */
	close(): void {
		this.open?.el.remove();
		this.open = null;
	}
}
