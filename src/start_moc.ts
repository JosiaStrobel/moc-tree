/** Create a start MOC that lists the current top-level folders, and select it in the settings. */
import { type App, Notice } from 'obsidian';
import { ask_new_note, create_note_file } from './create_note';
import { t } from './i18n';
import type { PluginSettings } from './settings';
import { append_links } from './structure_actions';
import type { StructureStore } from './structure_store';

/**
 * Ask for a title, create the folder note with all current top-level folders in their shown order
 * and use it as start MOC (`use_as_start`). Only the new file is written.
 */
export async function create_start_moc(
	app: App,
	store: StructureStore,
	settings: PluginSettings,
	use_as_start: (path: string) => Promise<void>,
): Promise<void> {
	const input = await ask_new_note(app, settings, true, t('start_moc.default_title'));
	if (!input) return;
	try {
		const roots = store.get_index().roots;
		const file = await create_note_file(app, settings, true, input);
		await append_links(app, settings.structureKey, file, roots.map((path) => ({ link: path, path })));
		await use_as_start(file.path);
		new Notice(t('notice.start_moc_created', { count: roots.length }));
	} catch (error) {
		console.error('moc-tree: creating the start folder note failed', error);
		new Notice(t('notice.create_failed'));
	}
}
