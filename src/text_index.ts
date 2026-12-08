/**
 * Note text held in memory for the text search: built only on request, read piece by piece,
 * cached by modification time; only changed notes are read again. Nothing is stored on disk.
 * Measured 2026-12-08: 960 notes, 1.4 MB text in the real vault, about 5.5 MB in memory.
 */
import { type App, Component, debounce, TFile } from 'obsidian';
import { type TextDoc, text_doc } from './text_search';

/** Notes read before giving the interface a turn. */
const CHUNK_SIZE = 50;
/** Delay before reading changed notes again, in ms. */
const UPDATE_DELAY_MS = 1000;

/** Text of the notes `paths()` returns; add as child of the view that uses it. */
export class TextIndex extends Component {
	private readonly docs = new Map<string, { mtime: number; doc: TextDoc }>();
	private readonly listeners = new Set<() => void>();
	private started = false;
	private built = false;
	private running = false;
	private again = false;
	private readonly schedule = debounce(() => void this.sync(), UPDATE_DELAY_MS, true);

	constructor(
		private readonly app: App,
		private readonly paths: () => Iterable<string>,
	) {
		super();
	}

	onload(): void {
		this.registerEvent(
			this.app.vault.on('modify', (file) => {
				if (this.started && this.docs.has(file.path)) this.schedule();
			}),
		);
		this.registerEvent(
			this.app.vault.on('delete', (file) => {
				if (this.docs.delete(file.path)) this.notify();
			}),
		);
		this.registerEvent(
			this.app.vault.on('rename', (file, old_path) => {
				const entry = this.docs.get(old_path);
				if (!entry) return;
				this.docs.delete(old_path);
				this.docs.set(file.path, { ...entry, doc: { ...entry.doc, path: file.path } });
				this.notify();
			}),
		);
		this.register(() => this.schedule.cancel());
	}

	onunload(): void {
		this.docs.clear();
		this.listeners.clear();
		this.started = false;
		this.built = false;
	}

	/** True once the first build is done; later updates keep the old text until read. */
	get ready(): boolean {
		return this.built;
	}

	/** Start building the index (once); call when the text search is switched on. */
	start(): void {
		if (this.started) return;
		this.started = true;
		void this.sync();
	}

	/** Drop the text and stop updating (text search switched off), so the memory is freed. */
	stop(): void {
		this.schedule.cancel();
		this.started = false;
		this.built = false;
		this.docs.clear();
	}

	/** Read new and changed notes soon, e.g. after the structure changed. */
	refresh(): void {
		if (this.started) this.schedule();
	}

	/** Prepared texts of the given paths, in their order; paths not read yet are left out. */
	docs_for(paths: Iterable<string>): TextDoc[] {
		const result: TextDoc[] = [];
		for (const path of paths) {
			const entry = this.docs.get(path);
			if (entry) result.push(entry.doc);
		}
		return result;
	}

	/** Prepared text of one note, if read. */
	get(path: string): TextDoc | undefined {
		return this.docs.get(path)?.doc;
	}

	/** Call `listener` after the index changed; returns a function that removes it. */
	on_change(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private notify(): void {
		for (const listener of this.listeners) listener();
	}

	/** Bring the index in line with the notes; a call while running repeats the pass afterwards. */
	private async sync(): Promise<void> {
		if (!this.started) return;
		if (this.running) {
			this.again = true;
			return;
		}
		this.running = true;
		let changed = false;
		try {
			do {
				this.again = false;
				changed = (await this.sync_once()) || changed;
			} while (this.again && this.started);
		} catch (error) {
			console.error('MOC Tree: reading note text failed', error);
		} finally {
			this.running = false;
		}
		if (!this.started) return;
		if (!this.built || changed) {
			this.built = true;
			this.notify();
		}
	}

	/** One pass: drop notes no longer wanted, read new and changed ones in chunks. */
	private async sync_once(): Promise<boolean> {
		const wanted = new Set(this.paths());
		let changed = false;
		for (const path of [...this.docs.keys()]) {
			if (!wanted.has(path)) changed = this.docs.delete(path) || changed;
		}
		let read = 0;
		for (const path of wanted) {
			if (!this.started) return changed;
			const file = this.app.vault.getAbstractFileByPath(path);
			if (!(file instanceof TFile)) continue;
			if (this.docs.get(path)?.mtime === file.stat.mtime) continue;
			const raw = await this.app.vault.cachedRead(file);
			// Switched off while reading: keep nothing.
			if (!this.started) return changed;
			this.docs.set(path, { mtime: file.stat.mtime, doc: text_doc(path, raw) });
			changed = true;
			if (++read % CHUNK_SIZE === 0) await sleep(0);
		}
		return changed;
	}
}
