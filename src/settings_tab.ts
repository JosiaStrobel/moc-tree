import { type App, PluginSettingTab, type SettingDefinitionItem, type TFile } from 'obsidian';
import { FolderSuggestModal } from './folder_suggest_modal';
import { t } from './i18n';
import type MainPlugin from './main';
import { clean_folder_path, managed_folders } from './scope';
import { ai_folder_issue, clean_tag, DEFAULT_SETTINGS, is_valid_property_key, is_valid_tag, parse_settings } from './settings';

/** Settings holding a list of folders. */
type FolderListKey = 'watchedFolders' | 'shownFolders';

/** Settings tab of the plugin, built with the declarative settings API. */
export class SettingsTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: MainPlugin,
	) {
		super(app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const settings = this.plugin.settings;
		return [
			{
				type: 'group',
				heading: t('settings.group.new_notes'),
				items: [
					{
						name: t('settings.new_note_folder.name'),
						desc: t('settings.new_note_folder.desc'),
						control: {
							type: 'folder',
							key: 'newNoteFolder',
							defaultValue: DEFAULT_SETTINGS.newNoteFolder,
							placeholder: DEFAULT_SETTINGS.newNoteFolder,
							includeRoot: true,
						},
					},
					{
						name: t('settings.file_naming.name'),
						desc: t('settings.file_naming.desc'),
						control: {
							type: 'dropdown',
							key: 'fileNaming',
							defaultValue: DEFAULT_SETTINGS.fileNaming,
							options: {
								timestamp: t('settings.file_naming.timestamp'),
								ask: t('settings.file_naming.ask'),
							},
						},
					},
				],
			},
			// Lists have no description in the API: a row without control above the list carries title and text.
			{
				type: 'group',
				items: [{ name: t('settings.watched_folders.heading'), desc: t('settings.watched_folders.desc') }],
			},
			{
				type: 'list',
				emptyState: t('settings.watched_folders.empty'),
				items: settings.watchedFolders.map((folder) => ({ name: folder })),
				onDelete: (index) => void this.update_folders('watchedFolders', (folders) => folders.splice(index, 1)),
				addItem: {
					name: t('settings.watched_folders.add'),
					action: () => this.pick_folder('watchedFolders'),
				},
			},
			{
				type: 'group',
				items: [{ name: t('settings.shown_folders.heading'), desc: t('settings.shown_folders.desc') }],
			},
			{
				type: 'list',
				emptyState: t('settings.shown_folders.empty'),
				items: settings.shownFolders.map((folder) => ({ name: folder })),
				onDelete: (index) => void this.update_folders('shownFolders', (folders) => folders.splice(index, 1)),
				addItem: {
					name: t('settings.shown_folders.add'),
					action: () => this.pick_folder('shownFolders'),
				},
			},
			{
				type: 'group',
				heading: t('settings.group.structure'),
				items: [
					{
						name: t('settings.structure_key.name'),
						desc: t('settings.structure_key.desc'),
						control: {
							type: 'text',
							key: 'structureKey',
							defaultValue: DEFAULT_SETTINGS.structureKey,
							placeholder: DEFAULT_SETTINGS.structureKey,
							validate: (value) =>
								is_valid_property_key(value.trim()) ? undefined : t('settings.structure_key.invalid'),
						},
					},
					{
						name: t('settings.start_moc.name'),
						desc: this.start_moc_desc(),
						control: {
							type: 'file',
							key: 'startMoc',
							defaultValue: DEFAULT_SETTINGS.startMoc,
							placeholder: t('settings.start_moc.placeholder'),
							filter: (file) => this.is_start_candidate(file),
						},
					},
					{
						name: t('command.create_start'),
						desc: t('settings.start_moc.create_desc'),
						visible: () => this.plugin.structure.get_index().start === null,
						action: () => void this.create_start_moc(),
					},
					{
						name: t('settings.trash_tag.name'),
						desc: t('settings.trash_tag.desc'),
						control: {
							type: 'text',
							key: 'trashTag',
							defaultValue: DEFAULT_SETTINGS.trashTag,
							placeholder: DEFAULT_SETTINGS.trashTag,
							validate: (value) => (is_valid_tag(clean_tag(value)) ? undefined : t('settings.trash_tag.invalid')),
						},
					},
					{
						name: t('settings.tree_size.name'),
						desc: t('settings.tree_size.desc'),
						control: {
							type: 'dropdown',
							key: 'treeSize',
							defaultValue: DEFAULT_SETTINGS.treeSize,
							options: {
								compact: t('settings.tree_size.compact'),
								normal: t('settings.tree_size.normal'),
								large: t('settings.tree_size.large'),
							},
						},
					},
				],
			},
			{
				type: 'group',
				heading: t('settings.group.ai'),
				items: [
					{
						name: t('settings.ai_folder.name'),
						desc: t('settings.ai_folder.desc'),
						control: {
							type: 'text',
							key: 'aiFolder',
							defaultValue: DEFAULT_SETTINGS.aiFolder,
							placeholder: DEFAULT_SETTINGS.aiFolder,
							validate: (value) => this.validate_ai_folder(value),
						},
					},
					{
						name: t('settings.structure_file.name'),
						desc: t('settings.structure_file.desc'),
						control: { type: 'toggle', key: 'structureFile', defaultValue: DEFAULT_SETTINGS.structureFile },
					},
				],
			},
		];
	}

	getControlValue(key: string): unknown {
		return (this.plugin.settings as unknown as Record<string, unknown>)[key];
	}

	/** Store a changed value through the settings parser, so invalid input never persists. */
	async setControlValue(key: string, value: unknown): Promise<void> {
		this.plugin.settings = parse_settings({ ...this.plugin.settings, [key]: value });
		await this.plugin.save_settings();
		if (key === 'startMoc') this.update();
	}

	/** Create a start MOC, then show the settings with it selected. */
	private async create_start_moc(): Promise<void> {
		await this.plugin.create_start_moc();
		this.update();
	}

	/** Description of the start MOC setting, with a warning if the chosen note cannot be used. */
	private start_moc_desc(): string {
		const desc = t('settings.start_moc.desc');
		const unusable = this.plugin.settings.startMoc !== '' && this.plugin.structure.get_index().start === null;
		return unusable ? `${desc} ${t('settings.start_moc.unusable')}` : desc;
	}

	/** Start MOC candidates: managed folder notes outside the trash. */
	private is_start_candidate(file: TFile): boolean {
		const note = this.plugin.structure.get_index().notes.get(file.path);
		return note !== undefined && note.managed && note.children !== null && !note.trashed;
	}

	/** Error text for an unusable AI folder, checked against the current managed folders. */
	private validate_ai_folder(value: string): string | undefined {
		const { newNoteFolder, watchedFolders } = this.plugin.settings;
		const issue = ai_folder_issue(value, managed_folders(newNoteFolder, watchedFolders));
		if (issue === 'empty') return t('settings.ai_folder.invalid_empty');
		if (issue === 'managed') return t('settings.ai_folder.invalid_managed');
		return undefined;
	}

	/** Let the user pick a vault folder and append it to a folder list. */
	private pick_folder(key: FolderListKey): void {
		new FolderSuggestModal(this.app, (folder) => {
			void this.update_folders(key, (folders) => folders.push(folder.path));
		}).open();
	}

	/** Apply a change to a folder list, save, and rebuild the list. */
	private async update_folders(key: FolderListKey, change: (folders: string[]) => void): Promise<void> {
		const folders = [...this.plugin.settings[key]];
		change(folders);
		this.plugin.settings = parse_settings({ ...this.plugin.settings, [key]: folders.map(clean_folder_path) });
		await this.plugin.save_settings();
		this.update();
	}
}
