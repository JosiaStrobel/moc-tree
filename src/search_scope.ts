/**
 * Search limited to one folder (no Obsidian dependency): the branch below a folder note, or a real
 * folder of the vault. See concept, point 11.
 */
import { is_in_folders } from './scope';
import { display_name, is_trashed, type StructureIndex } from './structure_index';

/** Where the search looks: below a folder note (`moc`) or inside a real folder (`folder`). */
export type SearchScope = { kind: 'moc'; path: string } | { kind: 'folder'; path: string };

/** What a scope admits: which notes count as hits, and which folders the tree opens towards them. */
export interface ScopeArea {
	contains: (path: string) => boolean;
	/** Folder notes whose rows lead to hits inside the scope; null if any folder may. */
	through: ReadonlySet<string> | null;
	/** Folder notes above the scope itself, opened so the way from the top shows. */
	above: readonly string[];
	/** Embed notes whose embedded folder may hold hits. */
	embed: (path: string) => boolean;
	/** Files of real folders ("Folders" section, embeds) that may be hits. */
	file: (path: string) => boolean;
	/** True if the "Folders" section may show hits. */
	section: boolean;
}

/** Paths below a folder note at any depth, without the note itself and without trashed notes. */
export function branch_paths(index: StructureIndex, moc: string): Set<string> {
	const found = new Set<string>();
	const stack = [moc];
	while (stack.length > 0) {
		const folder = stack.pop() as string;
		for (const child of index.children.get(folder) ?? []) {
			const path = child.path;
			if (path === null || path === moc || found.has(path)) continue;
			if (is_trashed(index, path) || index.in_trash.has(path)) continue;
			found.add(path);
			if (index.children.has(path)) stack.push(path);
		}
	}
	return found;
}

/** Folder notes above a note (transitively), following only parents in `within` if given. */
export function ancestors_of(index: StructureIndex, paths: Iterable<string>, within: ReadonlySet<string> | null = null): Set<string> {
	const ancestors = new Set<string>();
	const stack = [...paths];
	while (stack.length > 0) {
		const path = stack.pop() as string;
		for (const parent of index.parents.get(path) ?? []) {
			if (ancestors.has(parent) || (within !== null && !within.has(parent))) continue;
			ancestors.add(parent);
			stack.push(parent);
		}
	}
	return ancestors;
}

/** Area of a scope in the current index. */
export function scope_area(index: StructureIndex, scope: SearchScope): ScopeArea {
	if (scope.kind === 'folder') {
		const inside = (path: string) => is_in_folders(path, [scope.path]);
		return { contains: inside, through: null, above: [], embed: () => true, file: inside, section: true };
	}
	const branch = branch_paths(index, scope.path);
	const through = new Set([scope.path, ...[...branch].filter((path) => index.children.has(path))]);
	return {
		contains: (path) => branch.has(path),
		through,
		above: [scope.path, ...ancestors_of(index, [scope.path])],
		embed: (path) => branch.has(path),
		file: () => true,
		section: false,
	};
}

/** Folders the tree opens towards the hits: inside the scope only, plus the way down to it. */
export function scoped_ancestors(index: StructureIndex, hits: ReadonlySet<string>, area: ScopeArea | null): Set<string> {
	if (area === null || area.through === null) return ancestors_of(index, hits);
	if (hits.size === 0) return new Set();
	return new Set([...ancestors_of(index, hits, area.through), ...area.above]);
}

/** Name shown for a scope: title of the folder note, else the last part of the folder path. */
export function scope_name(index: StructureIndex, scope: SearchScope): string {
	const note = scope.kind === 'moc' ? index.notes.get(scope.path) : undefined;
	return note ? display_name(note) : (scope.path.split('/').pop() ?? scope.path);
}

/** Scope after a file or folder was renamed; the same object if it is not affected. */
export function rename_scope(scope: SearchScope, old_path: string, new_path: string): SearchScope {
	if (scope.path === old_path) return { ...scope, path: new_path };
	if (scope.kind === 'folder' && scope.path.startsWith(`${old_path}/`)) {
		return { ...scope, path: new_path + scope.path.slice(old_path.length) };
	}
	return scope;
}
