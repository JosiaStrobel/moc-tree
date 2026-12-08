import { is_within, type StructureIndex } from './structure_index';
import type { MoveRequest } from './structure_moves';

/** An entry picked with "Move" or "Also file in", waiting for "Put here" on a target. */
export interface PendingPut {
	path: string;
	/** Folder the entry was picked in; null for top level and orphans. */
	from: string | null;
	/** Keep the entry in `from` as well. */
	copy: boolean;
	/** Display name of a note picked outside the structure (folders section); unset otherwise. */
	name?: string;
}

/**
 * Move for putting the pending entry into folder `to` (null = orphans, i.e. only remove from
 * `from`): at the end of the list, or right after the entry `below` in it. Null where it cannot go:
 * into itself or a subfolder, into a folder that already lists it (except to reorder it there
 * with `below`), below itself, or to the orphans when nothing would be removed.
 */
export function put_request(
	index: StructureIndex,
	pending: PendingPut,
	to: string | null,
	below: string | null = null,
): MoveRequest | null {
	if (to === null) {
		if (pending.copy || pending.from === null) return null;
	} else {
		const reorder = below !== null && !pending.copy && pending.from === to;
		const listed = (index.parents.get(pending.path) ?? []).includes(to);
		if (below === pending.path || is_within(index, pending.path, to) || (listed && !reorder)) return null;
	}
	const anchor = to !== null && below !== null ? { path: below, after: true } : null;
	return { path: pending.path, from: pending.from, to, anchor, copy: pending.copy };
}

/**
 * True while the pending entry still exists, is not trashed and sits where it was picked.
 * Notes picked outside the structure only need to exist (`exists`).
 */
export function pending_valid(
	index: StructureIndex,
	pending: PendingPut,
	exists: (path: string) => boolean = () => false,
): boolean {
	const known = index.notes.has(pending.path) || (pending.name !== undefined && exists(pending.path));
	if (!known || index.in_trash.has(pending.path)) return false;
	if (pending.from === null) return true;
	return (index.children.get(pending.from) ?? []).some((child) => child.path === pending.path);
}

/** Holds the pending entry while the sidebar is open; not saved. */
export class TreeClipboard {
	private current: PendingPut | null = null;

	constructor(private readonly on_change: () => void) {}

	get pending(): PendingPut | null {
		return this.current;
	}

	/** Pick an entry, or clear with null; triggers a re-render. */
	set(pending: PendingPut | null): void {
		this.current = pending;
		this.on_change();
	}

	/** Silently drop the entry if it vanished or moved meanwhile (sync, delete). */
	revalidate(index: StructureIndex, exists?: (path: string) => boolean): void {
		if (this.current && !pending_valid(index, this.current, exists)) this.current = null;
	}
}
