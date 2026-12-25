/** Structure index after a move, computed before the files are written, so the tree reacts at once. */
import { build_structure_index, type ChildLink, type StructureIndex } from './structure_index';
import type { MoveRequest } from './structure_moves';

/** `index` with `request` applied, like `move_entry` does it in the files; null if a note is unknown. */
export function preview_move(index: StructureIndex, request: MoveRequest, start_path: string): StructureIndex | null {
	const { path, from, to, anchor, copy } = request;
	const notes = new Map(index.notes);
	const without_entry = (children: readonly ChildLink[]) => children.filter((child) => child.path !== path);
	if (!notes.has(path)) return null;
	if (to !== null) {
		const target = notes.get(to);
		if (!target?.children) return null;
		const children = without_entry(target.children);
		const neighbor = anchor ? children.findIndex((child) => child.path === anchor.path) : -1;
		const position = neighbor < 0 || !anchor ? children.length : neighbor + (anchor.after ? 1 : 0);
		const link = target.children.find((child) => child.path === path) ?? { link: path, path };
		children.splice(position, 0, link);
		notes.set(to, { ...target, children });
	}
	if (from !== null && from !== to && !copy) {
		const source = notes.get(from);
		if (!source?.children) return null;
		notes.set(from, { ...source, children: without_entry(source.children) });
	}
	return build_structure_index([...notes.values()], start_path);
}
