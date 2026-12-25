import { type App, type Component, debounce, getAllTags, getLinkpath, Notice, type TFile } from 'obsidian';
import { read_branch_color } from './branch_color';
import { preview_move } from './move_preview';
import { read_note_command } from './note_command';
import { read_note_folder } from './note_folder';
import { managed_folders, is_in_folders } from './scope';
import type { PluginSettings } from './settings';
import { has_structure, read_aliases, read_title, structure_link_texts } from './structure_frontmatter';
import { move_entry, move_problem, type MoveRequest } from './structure_moves';
import { has_trash_tag } from './trash_tag';
import { build_structure_index, type ChildLink, type NoteInput, type StructureIndex } from './structure_index';

/** Delay before rebuilding after file events, in ms. */
const REBUILD_DELAY_MS = 300;

/** Longest wait for the metadata of a written move, in ms; an unchanged file never reports any. */
const CONFIRM_TIMEOUT_MS = 2000;

/** Index input for a non-Markdown file filed in a structure list: named by its file name. */
function read_attachment(file: TFile): NoteInput {
	const empty = { title: null, aliases: [], managed: false, children: null, trashed: false, has_body: false };
	return { path: file.path, basename: file.name, ...empty, attachment: true };
}

/** Read one file's metadata into an index input. */
function read_note(app: App, file: TFile, managed: boolean, settings: PluginSettings): NoteInput {
	if (file.extension !== 'md') return read_attachment(file);
	const key = settings.structureKey;
	const cache = app.metadataCache.getFileCache(file);
	const frontmatter = cache?.frontmatter;
	let children: ChildLink[] | null = null;
	if (has_structure(frontmatter, key)) {
		children = structure_link_texts(cache?.frontmatterLinks, key).map((link) => ({
			link,
			path: app.metadataCache.getFirstLinkpathDest(getLinkpath(link), file.path)?.path ?? null,
		}));
	}
	return {
		path: file.path,
		basename: file.basename,
		title: read_title(frontmatter),
		aliases: read_aliases(frontmatter),
		managed,
		children,
		trashed: cache ? has_trash_tag(getAllTags(cache) ?? [], settings.trashTag) : false,
		has_body: cache?.sections?.some((section) => section.type !== 'yaml') ?? false,
		color: read_branch_color(frontmatter),
		command: read_note_command(frontmatter),
		folder: read_note_folder(frontmatter),
	};
}

/** All managed notes plus the outside notes reachable through structure lists. */
export function collect_note_inputs(app: App, settings: PluginSettings): NoteInput[] {
	const folders = managed_folders(settings.newNoteFolder, settings.watchedFolders);
	const inputs = new Map<string, NoteInput>();
	for (const file of app.vault.getMarkdownFiles()) {
		if (is_in_folders(file.path, folders)) inputs.set(file.path, read_note(app, file, true, settings));
	}
	// Follow links leaving the managed folders, so moved notes keep their place in the tree.
	const pending = [...inputs.values()];
	while (pending.length > 0) {
		for (const child of pending.pop()?.children ?? []) {
			if (child.path === null || inputs.has(child.path)) continue;
			const file = app.vault.getFileByPath(child.path);
			if (!file) continue;
			const input = read_note(app, file, false, settings);
			inputs.set(file.path, input);
			pending.push(input);
		}
	}
	return [...inputs.values()];
}

/** Lazily built structure index that refreshes (debounced) on vault and metadata changes. */
export class StructureStore {
	private index: StructureIndex | null = null;
	private readonly listeners = new Set<() => void>();
	private readonly schedule_rebuild = debounce(() => this.rebuild_if_settled(), REBUILD_DELAY_MS, true);
	/** Moves shown in the index but not completely written yet. */
	private open_moves = 0;
	/** Folders written by a move whose new metadata has not arrived; until then a rebuild shows the old state. */
	private readonly unconfirmed = new Set<string>();
	private readonly stop_waiting = debounce(
		() => {
			this.unconfirmed.clear();
			this.schedule_rebuild();
		},
		CONFIRM_TIMEOUT_MS,
		true,
	);
	/** Moves are written one after another, so quick ones build on the file state of the previous one. */
	private move_queue: Promise<void> = Promise.resolve();

	constructor(
		private readonly app: App,
		private readonly get_settings: () => PluginSettings,
	) {}

	/** Hook into metadata and vault events; everything is released with the component. */
	attach(component: Component): void {
		const schedule = () => this.schedule_rebuild();
		component.registerEvent(
			this.app.metadataCache.on('changed', (file) => {
				this.unconfirmed.delete(file.path);
				schedule();
			}),
		);
		component.registerEvent(this.app.metadataCache.on('deleted', schedule));
		component.registerEvent(this.app.metadataCache.on('resolved', schedule));
		component.registerEvent(this.app.vault.on('rename', schedule));
		component.register(() => {
			this.schedule_rebuild.cancel();
			this.stop_waiting.cancel();
		});
	}

	/** Current index; built on first access after a change. */
	get_index(): StructureIndex {
		const settings = this.get_settings();
		this.index ??= build_structure_index(collect_note_inputs(this.app, settings), settings.startMoc);
		return this.index;
	}

	/** Drop the cached index (e.g. after settings changes) and notify listeners. */
	invalidate(): void {
		this.index = null;
		this.notify();
	}

	/** Show a move at once and write it in the background; resolves when it is written. */
	move(request: MoveRequest): Promise<void> {
		const index = this.get_index();
		const problem = move_problem(index, request);
		if (problem !== null) {
			new Notice(problem);
			return Promise.resolve();
		}
		const { structureKey, startMoc } = this.get_settings();
		this.open_moves++;
		this.move_queue = this.move_queue.then(() => this.write_move(structureKey, request));
		const preview = preview_move(index, request, startMoc);
		if (preview) {
			this.index = preview;
			this.notify();
		}
		return this.move_queue;
	}

	/** Write a move; if that fails, go back to what the files say. */
	private async write_move(key: string, request: MoveRequest): Promise<void> {
		for (const path of [request.to, request.copy ? null : request.from]) {
			if (path !== null) this.unconfirmed.add(path);
		}
		let written = false;
		try {
			written = await move_entry(this.app, key, request);
		} catch (error) {
			console.error('MOC Tree: move failed', error);
		}
		this.open_moves--;
		if (!written) this.unconfirmed.clear();
		this.schedule_rebuild();
		this.stop_waiting();
	}

	/** Rebuild from the metadata, unless it lags behind the moves shown; their end schedules again. */
	private rebuild_if_settled(): void {
		if (this.open_moves === 0 && this.unconfirmed.size === 0) this.invalidate();
	}

	private notify(): void {
		for (const listener of this.listeners) listener();
	}

	/** Subscribe to index changes; returns the unsubscribe function. */
	on_change(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
}
