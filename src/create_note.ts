import { type App, normalizePath, Notice, TFile, TFolder } from 'obsidian';
import { t } from './i18n';
import { NewNoteModal, type NewNoteInput } from './new_note_modal';
import { add_child } from './structure_actions';
import { build_note_content, default_file_name, type NoteProperty, unique_name } from './note_naming';
import type { PluginSettings } from './settings';

/** Create missing folders along a path. */
async function ensure_folder(app: App, path: string): Promise<void> {
	let current = '';
	for (const segment of path.split('/').filter((part) => part !== '')) {
		current = current === '' ? segment : `${current}/${segment}`;
		const existing = app.vault.getAbstractFileByPath(current);
		if (existing instanceof TFolder) continue;
		if (existing) throw new Error(`Not a folder: ${current}`);
		await app.vault.createFolder(current);
	}
}

/** Create the note file with a free name in the folder for new notes; never overwrites. */
export async function create_note_file(
	app: App,
	settings: PluginSettings,
	is_folder: boolean,
	input: NewNoteInput,
	/** Extra properties, e.g. `moc-command` of a shortcut note. */
	props: readonly NoteProperty[] = [],
): Promise<TFile> {
	const folder = normalizePath(settings.newNoteFolder);
	await ensure_folder(app, settings.newNoteFolder);
	const path_for = (name: string): string => normalizePath(folder === '/' ? `${name}.md` : `${folder}/${name}.md`);
	const is_taken = (name: string): boolean => app.vault.getAbstractFileByPath(path_for(name)) !== null;
	const base = input.file_name ?? default_file_name(settings.fileNaming, input.title, new Date());
	const name = unique_name(base, is_taken);
	const content = build_note_content(input.title, is_folder ? settings.structureKey : null, input.synonyms, props);
	return await app.vault.create(path_for(name), content);
}

/** Show the new-note dialog; resolves null when it is cancelled. */
export function ask_new_note(
	app: App,
	settings: PluginSettings,
	is_folder: boolean,
	initial_title = '',
): Promise<NewNoteInput | null> {
	return new Promise((resolve) => {
		new NewNoteModal(app, is_folder, settings.fileNaming === 'ask', resolve, initial_title).open();
	});
}

/**
 * Ask for title (and file name if configured), then create and open a new note or folder note.
 * With `parent`, the new note is appended to that folder's structure list.
 */
export async function open_new_note_dialog(
	app: App,
	settings: PluginSettings,
	is_folder: boolean,
	parent: TFile | null = null,
): Promise<void> {
	const input = await ask_new_note(app, settings, is_folder);
	if (input) await create_and_open(app, settings, is_folder, input, parent);
}

/** Create the note from the dialog input, open it and file it in `parent` if given. */
export async function create_and_open(
	app: App,
	settings: PluginSettings,
	is_folder: boolean,
	input: NewNoteInput,
	parent: TFile | null,
	props: readonly NoteProperty[] = [],
): Promise<void> {
	try {
		const file = await create_note_file(app, settings, is_folder, input, props);
		await app.workspace.getLeaf(false).openFile(file);
		if (parent) await add_child(app, settings.structureKey, parent, file);
	} catch (error) {
		console.error('moc-tree: creating note failed', error);
		new Notice(t('notice.create_failed'));
	}
}
