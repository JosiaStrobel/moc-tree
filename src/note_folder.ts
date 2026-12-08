/** Embedded folders: `moc-folder` shows a real folder read-only inside the tree (no Obsidian dependency). */
import { clean_folder_path } from './scope';

/** Frontmatter property of a normal note that embeds a real folder. */
export const FOLDER_KEY = 'moc-folder';

/** The `moc-folder` value as clean folder path if it is a non-empty string, else null. */
export function read_note_folder(frontmatter: Record<string, unknown> | undefined): string | null {
	const value = frontmatter?.[FOLDER_KEY];
	if (typeof value !== 'string') return null;
	const folder = clean_folder_path(value);
	return folder === '' ? null : folder;
}

/**
 * True if `folder` may be embedded: not the vault root, and neither inside a managed folder nor
 * containing one, since managed notes would then appear twice in the tree.
 */
export function can_embed(folder: string, managed: readonly string[]): boolean {
	const path = clean_folder_path(folder);
	if (path === '') return false;
	return managed.every((raw) => {
		const root = clean_folder_path(raw);
		return root !== '' && root !== path && !path.startsWith(`${root}/`) && !root.startsWith(`${path}/`);
	});
}

/** New `moc-folder` value after renaming `old_path` to `new_path`; null if the folder is not affected. */
export function renamed_folder(folder: string, old_path: string, new_path: string): string | null {
	if (folder === old_path) return new_path;
	return folder.startsWith(`${old_path}/`) ? new_path + folder.slice(old_path.length) : null;
}
