/**
 * Field under a tree row showing where the search terms occur in the note text. Opens on mouse
 * hover, or pinned by tapping the text marker (touch and pen have no hover); one at a time.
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
	show(row: HTMLElement, snippet: TextSnippet | null, pinned: boolean): void {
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
		this.open = { row, el, pinned };
	}

	/** Close the field unless it was pinned by a tap. */
	hover_end(row: HTMLElement): void {
		if (this.open?.row === row && !this.open.pinned) this.close();
	}

	/** Pin the field of the row, or close it if already pinned. */
	toggle(row: HTMLElement, snippet: () => TextSnippet | null): void {
		if (this.open?.row === row && this.open.pinned) this.close();
		else this.show(row, snippet(), true);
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
