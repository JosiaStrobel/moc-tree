import { setIcon, setTooltip } from 'obsidian';
import { attachment_icon } from './attachment_icon';
import type { ShortcutState } from './command_shortcut';
import { t } from './i18n';
import type { StructureIndex, TreeEntry } from './structure_index';
import { render_markers } from './tree_markers';

/** Deepest level with its own indentation step in the stylesheet. */
export const MAX_INDENT_DEPTH = 12;

/** Row icon per kind; folders show an open folder while expanded. */
/** Plain notes get no icon; their name starts where a folder's icon sits, under the parent's name. */
const ROW_ICONS: Record<TreeEntry['kind'], (open: boolean) => string | null> = {
	moc: (open) => (open ? 'folder-open' : 'folder'),
	note: () => null,
	dead: () => 'file-x',
	cycle: () => 'folder-sync',
	embed: () => 'folder-symlink',
};

/** How a row is shown at its position. */
export interface RowState {
	/** Tree position key; null for dead links. */
	key: string | null;
	depth: number;
	parent: string | null;
	is_open: boolean;
	is_match: boolean;
	/** Found only by similarity (see `similar_search.ts`). */
	is_similar: boolean;
	/** Set for text hits: opens the snippet from the text marker. */
	on_text_marker?: ((event: MouseEvent) => void) | null;
	child_count: number;
	/** Set for shortcut notes (`moc-command`). */
	shortcut?: ShortcutState | null;
	/** Set for embeds whose folder cannot be shown: the reason, as tooltip. */
	embed_problem?: string | null;
}

/**
 * Split a folder row whose note has own text: the right third opens the note, the rest of the
 * row keeps toggling the folder.
 */
export function add_note_half(row: HTMLElement, label: string, on_open: (event: MouseEvent) => void): void {
	row.addClass('moc-tree-split');
	const half = row.createDiv({ cls: 'moc-tree-note-half', attr: { 'aria-label': label } });
	half.addEventListener('click', (event) => {
		event.stopPropagation();
		on_open(event);
	});
}

/** Create the row element with icon, name, markers and child count (listeners are added by the caller). */
export function create_row(item_el: HTMLElement, index: StructureIndex, entry: TreeEntry, state: RowState): HTMLElement {
	const row = item_el.createDiv({ cls: 'tree-item-self is-clickable moc-tree-row' });
	row.addClass(`moc-tree-${entry.kind}`);
	row.toggleClass('is-open', state.is_open);
	row.toggleClass('is-match', state.is_match);
	row.toggleClass('is-similar', state.is_similar);
	// Depth drives the indentation in CSS, so folder surfaces can span the full width.
	row.dataset.depth = String(Math.min(state.depth, MAX_INDENT_DEPTH));
	if (entry.path !== null && state.key !== null) {
		row.dataset.path = entry.path;
		row.dataset.key = state.key;
	}
	const shortcut = state.shortcut ?? null;
	const attachment = entry.path !== null && index.notes.get(entry.path)?.attachment === true;
	const icon = shortcut?.icon ?? (attachment && entry.path !== null ? attachment_icon(entry.path) : ROW_ICONS[entry.kind](state.is_open));
	if (shortcut) {
		row.addClass('moc-tree-shortcut');
		if (shortcut.missing) {
			row.addClass('is-missing');
			setTooltip(row, t('view.shortcut_missing', { id: entry.command ?? '' }));
		}
	}
	const embed_problem = state.embed_problem ?? null;
	if (embed_problem !== null) {
		row.addClass('is-missing');
		setTooltip(row, embed_problem);
	}
	if (icon !== null) setIcon(row.createDiv({ cls: 'moc-tree-row-icon' }), icon);
	row.createDiv({ cls: 'tree-item-inner', text: entry.name });
	render_markers(row, index, entry, state.parent, { similar: state.is_similar, on_text: state.on_text_marker ?? null });
	if (state.child_count > 0) row.createDiv({ cls: 'moc-tree-count', text: String(state.child_count) });
	return row;
}
