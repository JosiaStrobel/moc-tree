/** Embedded folders in the tree: collect their real folder trees, search them, create embeds. */
import { type App, type Menu, Notice, type TFile } from 'obsidian';
import { ask_new_note, create_note_file } from './create_note';
import { position_key } from './expand_state';
import { build_folder_tree, filter_folder_tree, folder_chain, type FolderNode } from './folder_tree';
import { find_positions } from './tree_find';
import { FolderSuggestModal } from './folder_suggest_modal';
import { t } from './i18n';
import { item_tooltip } from './menu_tooltips';
import { can_embed, FOLDER_KEY } from './note_folder';
import { managed_folders } from './scope';
import type { PluginSettings } from './settings';
import { add_child } from './structure_actions';
import type { StructureIndex } from './structure_index';
import { query_terms } from './search_query';
import type { ScopeArea } from './search_scope';
import type { TreeClipboard } from './tree_clipboard';
import { collect_folder_files } from './tree_folders';

/** Why an embed shows nothing: its folder is missing or holds managed notes. */
export type EmbedProblem = 'missing' | 'managed';

/** Real folder trees of all embeds in the index, plus the problem of each unusable folder. */
export interface EmbeddedFolders {
	trees: ReadonlyMap<string, FolderNode>;
	problems: ReadonlyMap<string, EmbedProblem>;
}

/** What the tree renders below embeds in one pass: the folders and, while searching, the hits. */
export interface EmbedView {
	folders: EmbeddedFolders;
	/** Embed note path → folder tree reduced to the search hits; empty without a search. */
	hits: ReadonlyMap<string, FolderNode>;
}

/** Embedded folder per untrashed embed note of the index. */
function embed_notes(index: StructureIndex): Map<string, string> {
	const found = new Map<string, string>();
	for (const note of index.notes.values()) {
		if (note.folder && note.children === null && !note.trashed) found.set(note.path, note.folder);
	}
	return found;
}

/** Read the real folders the embeds of the index show; missing and managed folders get a problem. */
export function collect_embedded_folders(app: App, index: StructureIndex, settings: PluginSettings): EmbeddedFolders {
	const managed = managed_folders(settings.newNoteFolder, settings.watchedFolders);
	const problems = new Map<string, EmbedProblem>();
	const usable: string[] = [];
	for (const folder of new Set(embed_notes(index).values())) {
		if (!can_embed(folder, managed)) problems.set(folder, 'managed');
		else if (!app.vault.getFolderByPath(folder)) problems.set(folder, 'missing');
		else usable.push(folder);
	}
	const files = collect_folder_files(app, usable);
	return { trees: new Map(usable.map((folder) => [folder, build_folder_tree(folder, files)])), problems };
}

/** Search hits inside embeds (within the scope's `area`): embed note path → its folder tree reduced to the hits. */
export function embedded_hits(
	index: StructureIndex,
	embedded: EmbeddedFolders,
	query: string,
	area: ScopeArea | null = null,
): Map<string, FolderNode> {
	const hits = new Map<string, FolderNode>();
	if (query_terms(query).length === 0) return hits;
	for (const [path, folder] of embed_notes(index)) {
		if (area && !area.embed(path)) continue;
		const tree = embedded.trees.get(folder);
		const kept = tree ? filter_folder_tree(tree, query, area?.file) : null;
		if (kept) hits.set(path, kept);
	}
	return hits;
}

/**
 * Expand keys that reveal a file inside an embedded folder (the first embed placed in the tree
 * that contains it), and the key of its row; null if no such embed exists.
 */
export function embed_reveal(index: StructureIndex, file_path: string): { keys: string[]; row_key: string } | null {
	for (const [path, folder] of embed_notes(index)) {
		const chain = folder_chain([folder], file_path);
		const position = chain ? find_positions(index, path, 1)[0] : undefined;
		if (!chain || !position) continue;
		const embed_key = position_key(position, path);
		const prefix = `${embed_key}\n`;
		return {
			keys: [
				...position.map((moc, depth) => position_key(position.slice(0, depth), moc)),
				embed_key,
				...chain.slice(1).map((sub) => prefix + sub),
			],
			row_key: prefix + file_path,
		};
	}
	return null;
}

/** Tooltip text for an unusable embed. */
export function embed_problem_text(problem: EmbedProblem, folder: string): string {
	return t(problem === 'missing' ? 'view.embed_missing' : 'view.embed_managed', { folder });
}

/**
 * Ask for the title (folder name proposed) and create the embed note for `folder`; with `parent`
 * it is appended to that folder note. Resolves the new note and its title, or null if cancelled.
 */
async function create_embed_note(
	app: App,
	settings: PluginSettings,
	folder: string,
	parent: TFile | null,
): Promise<{ file: TFile; title: string } | null> {
	const input = await ask_new_note(app, settings, false, folder.slice(folder.lastIndexOf('/') + 1));
	if (!input) return null;
	try {
		const file = await create_note_file(app, settings, false, input, [[FOLDER_KEY, folder]]);
		if (parent) await add_child(app, settings.structureKey, parent, file);
		return { file, title: input.title };
	} catch (error) {
		console.error('moc-tree: creating embed failed', error);
		new Notice(t('notice.create_failed'));
		return null;
	}
}

/** "Embed folder here" on a folder note: pick a folder, the new embed is appended to the list. */
export function add_embed_here_item(menu: Menu, app: App, settings: PluginSettings, parent: TFile): void {
	const managed = managed_folders(settings.newNoteFolder, settings.watchedFolders);
	menu.addItem((item) => {
		item_tooltip(item, t('tip.embed_folder_here'));
		item
			.setTitle(t('menu.embed_folder_here'))
			.setIcon('folder-symlink')
			.onClick(() =>
				new FolderSuggestModal(
					app,
					(folder) => void create_embed_note(app, settings, folder.path, parent),
					(folder) => can_embed(folder.path, managed),
				).open(),
			);
	});
}

/**
 * "Embed in structure" on a root of the folders section: creates the embed note for this folder
 * and picks it, so "Put here" files it.
 */
export function add_embed_in_structure_item(
	menu: Menu,
	app: App,
	settings: PluginSettings,
	clipboard: TreeClipboard,
	folder: string,
): void {
	if (!can_embed(folder, managed_folders(settings.newNoteFolder, settings.watchedFolders))) return;
	menu.addItem((item) =>
		item
			.setTitle(t('menu.embed_in_structure'))
			.setIcon('folder-symlink')
			.onClick(() => {
				void (async () => {
					const created = await create_embed_note(app, settings, folder, null);
					if (created) clipboard.set({ path: created.file.path, from: null, copy: false, name: created.title });
				})();
			}),
	);
}
