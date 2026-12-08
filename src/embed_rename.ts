/** Keep `moc-folder` of embed notes in step when a real folder is renamed or moved. */
import { type App, type TAbstractFile, TFolder } from 'obsidian';
import { set_scalar } from './frontmatter_lines';
import { FOLDER_KEY, renamed_folder } from './note_folder';
import { edit_file } from './structure_actions';
import type { StructureStore } from './structure_store';

/**
 * After a folder rename, rewrite the `moc-folder` line of every embed note that showed it or a
 * folder inside it; line by line, other properties stay untouched. Obsidian does not update
 * plain-text properties itself.
 */
export async function follow_folder_rename(
	app: App,
	store: StructureStore,
	file: TAbstractFile,
	old_path: string,
): Promise<void> {
	if (!(file instanceof TFolder)) return;
	// The index still holds the values from before the rename (frontmatter did not change).
	for (const note of store.get_index().notes.values()) {
		const next = note.folder ? renamed_folder(note.folder, old_path, file.path) : null;
		if (next === null) continue;
		// The embed note may have moved with the same rename.
		const path = renamed_folder(note.path, old_path, file.path) ?? note.path;
		const target = app.vault.getFileByPath(path);
		if (!target) continue;
		try {
			await edit_file(app, target, (text) => set_scalar(text, FOLDER_KEY, next));
		} catch (error) {
			console.error('moc-tree: updating moc-folder failed', error);
		}
	}
}
