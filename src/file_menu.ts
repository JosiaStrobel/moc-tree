import { type App, type Menu, type TAbstractFile, TFile } from 'obsidian';
import { add_change_title_item } from './change_title';
import { FILE_MENU_SOURCE } from './file_actions';
import { t } from './i18n';
import { is_in_folders, managed_folders } from './scope';
import type { PluginSettings } from './settings';
import { reveal_in_structure } from './structure_view_open';
import { add_trash_item } from './trash_actions';

/** File menu (explorer, tab header) items: reveal in structure; for managed notes also change title and trash. */
export function file_menu_handler(app: App, get_settings: () => PluginSettings) {
	return (menu: Menu, file: TAbstractFile, source: string): void => {
		// The sidebar's own menus already offer these items.
		if (source === FILE_MENU_SOURCE || !(file instanceof TFile)) return;
		const settings = get_settings();
		const is_note = file.extension === 'md';
		const managed = is_note && is_in_folders(file.path, managed_folders(settings.newNoteFolder, settings.watchedFolders));
		if (!managed && !is_in_folders(file.path, settings.shownFolders)) return;
		menu.addItem((item) =>
			item
				.setTitle(t('menu.reveal'))
				.setIcon('locate-fixed')
				.onClick(() => void reveal_in_structure(app, file.path)),
		);
		if (!managed) return;
		add_change_title_item(menu, app, file);
		add_trash_item(menu, app, settings, file);
	};
}
