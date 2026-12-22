import { getLanguage, Notice, Plugin } from 'obsidian';
import { create_api, type MocTreeApi } from './api';
import { follow_folder_rename } from './embed_rename';
import { open_new_note_dialog } from './create_note';
import { set_language, t } from './i18n';
import { check_structure } from './check_structure';
import { can_create_shortcuts } from './command_shortcut';
import { open_new_shortcut_dialog } from './new_shortcut';
import { LinkSuggest } from './link_suggest';
import { add_missing_titles } from './missing_titles';
import { file_menu_handler } from './file_menu';
import { DEFAULT_SETTINGS, parse_settings, type PluginSettings } from './settings';
import { SettingsTab } from './settings_tab';
import { file_at } from './structure_actions';
import { create_start_moc } from './start_moc';
import { StructureExportWriter } from './structure_export_writer';
import { StructureStore } from './structure_store';
import { STRUCTURE_VIEW_TYPE, StructureView } from './structure_view';
import { open_structure_view, reveal_in_structure } from './structure_view_open';
import { title_link_post_processor } from './title_links';
import { title_link_extension } from './title_links_editor';
import { TitleSync } from './title_sync';
import { file_is_trashed, move_to_trash } from './trash_actions';
import { is_in_folders, managed_folders } from './scope';

/** Plugin entry: lifecycle and registration only, logic lives in modules. */
export default class MainPlugin extends Plugin {
	settings: PluginSettings = { ...DEFAULT_SETTINGS };
	structure = new StructureStore(this.app, () => this.settings);
	title_sync = new TitleSync(this.app, () => this.settings);
	structure_file = new StructureExportWriter(this.app, this.structure, () => this.settings);
	/** Public API for other plugins, e.g. `app.plugins.getPlugin('moc-tree')?.api`. */
	api: MocTreeApi = create_api(this.app, () => this.settings);

	/** Show the tree when the user turns the plugin on (not on every app start). */
	onUserEnable(): void {
		this.app.workspace.onLayoutReady(() => void open_structure_view(this.app));
	}

	async onload(): Promise<void> {
		set_language(getLanguage());
		await this.load_settings();
		this.addSettingTab(new SettingsTab(this.app, this));
		this.structure.attach(this);
		this.title_sync.attach(this);
		this.structure_file.attach(this);
		this.registerMarkdownPostProcessor(title_link_post_processor(this.app, this.structure));
		this.registerEditorExtension(title_link_extension(this.app, this.structure));
		this.registerEditorSuggest(new LinkSuggest(this.app, this.structure));
		this.registerEvent(this.app.vault.on('rename', (file, old_path) => void this.follow_start_moc(file.path, old_path)));
		this.registerEvent(
			this.app.vault.on('rename', (file, old_path) => void follow_folder_rename(this.app, this.structure, file, old_path)),
		);
		this.registerEvent(this.app.workspace.on('file-menu', file_menu_handler(this.app, () => this.settings)));
		this.addCommand({
			id: 'new-note',
			name: t('command.new_note'),
			callback: () => void open_new_note_dialog(this.app, this.settings, false),
		});
		this.addCommand({
			id: 'new-folder',
			name: t('command.new_folder'),
			// Without a chosen parent, new folders join the ordered top level of the start MOC.
			callback: () =>
				void open_new_note_dialog(this.app, this.settings, true, file_at(this.app, this.structure.get_index().start)),
		});
		this.addCommand({
			id: 'new-shortcut',
			name: t('command.new_shortcut'),
			checkCallback: (checking) => {
				if (!can_create_shortcuts(this.app)) return false;
				if (!checking) open_new_shortcut_dialog(this.app, this.settings);
				return true;
			},
		});
		this.addCommand({
			id: 'create-start-moc',
			name: t('command.create_start'),
			checkCallback: (checking) => {
				if (this.structure.get_index().start !== null) return false;
				if (!checking) void this.create_start_moc();
				return true;
			},
		});
		this.addCommand({
			id: 'open-start-moc',
			name: t('command.open_start'),
			checkCallback: (checking) => {
				const file = file_at(this.app, this.structure.get_index().start);
				if (!file) return false;
				if (!checking) void this.app.workspace.getLeaf(false).openFile(file);
				return true;
			},
		});
		this.registerView(STRUCTURE_VIEW_TYPE, (leaf) => new StructureView(leaf, this.structure, () => this.settings, (change) => this.update_shown_folders(change)));
		this.addRibbonIcon('list-tree', t('command.open_structure'), () => void open_structure_view(this.app));
		this.addCommand({
			id: 'open-structure',
			name: t('command.open_structure'),
			callback: () => void open_structure_view(this.app),
		});
		this.addCommand({
			id: 'reveal-active-note',
			name: t('command.reveal_active'),
			checkCallback: (checking) => {
				const file = this.app.workspace.getActiveFile();
				if (!file) return false;
				if (!checking) void reveal_in_structure(this.app, file.path);
				return true;
			},
		});
		this.addCommand({
			id: 'check-structure',
			name: t('command.check_structure'),
			callback: () => void check_structure(this.app, this.structure, this.settings.structureKey),
		});
		this.register_trash_command();
		this.addCommand({
			id: 'add-missing-titles',
			name: t('command.add_missing_titles'),
			callback: () => add_missing_titles(this.app, this.structure),
		});
		this.addCommand({
			id: 'write-structure-file',
			name: t('command.write_structure_file'),
			callback: () => void this.write_structure_file(),
		});
	}

	/** Command: write the structure file for AI tools now. */
	private async write_structure_file(): Promise<void> {
		try {
			new Notice(t('notice.structure_file_written', { path: await this.structure_file.write() }));
		} catch (error) {
			console.error('MOC Tree: writing the structure file failed', error);
			new Notice(t('notice.structure_file_failed'));
		}
	}

	/** Command: put the active managed note into the trash. */
	private register_trash_command(): void {
		this.addCommand({
			id: 'move-to-trash',
			name: t('command.move_to_trash'),
			checkCallback: (checking) => {
				const file = this.app.workspace.getActiveFile();
				const folders = managed_folders(this.settings.newNoteFolder, this.settings.watchedFolders);
				if (!file || file.extension !== 'md' || !is_in_folders(file.path, folders)) return false;
				if (file_is_trashed(this.app, this.settings, file)) return false;
				if (!checking) void move_to_trash(this.app, this.settings, file);
				return true;
			},
		});
	}

	/** Keep the start MOC setting pointing at its note when the note is renamed or moved. */
	private async follow_start_moc(path: string, old_path: string): Promise<void> {
		if (old_path === this.settings.startMoc) await this.set_start_moc(path);
	}

	/** Create a start MOC from the current top-level folders and select it. */
	async create_start_moc(): Promise<void> {
		await create_start_moc(this.app, this.structure, this.settings, (path) => this.set_start_moc(path));
	}

	/** Select the start MOC and save. */
	async set_start_moc(path: string): Promise<void> {
		this.settings = { ...this.settings, startMoc: path };
		await this.save_settings();
	}

	/** Load and validate settings from data.json. */
	async load_settings(): Promise<void> {
		this.settings = parse_settings(await this.loadData());
	}

	/** Persist the current settings to data.json. */
	/** Apply a change to the shown folders and save (the sidebar redraws through the store). */
	async update_shown_folders(change: (folders: string[]) => string[]): Promise<void> {
		this.settings = parse_settings({ ...this.settings, shownFolders: change([...this.settings.shownFolders]) });
		await this.save_settings();
	}

	async save_settings(): Promise<void> {
		await this.saveData(this.settings);
		this.structure.invalidate();
	}
}
