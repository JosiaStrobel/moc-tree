import { type App, Modal, Setting, type TFile } from 'obsidian';
import { t } from './i18n';
import { sanitize_file_name } from './note_naming';

/** Dialog asking for a new file name (without extension); renames through the file manager. */
export class RenameFileModal extends Modal {
	private value: string;

	constructor(
		app: App,
		private readonly file: TFile,
	) {
		super(app);
		this.value = file.basename;
	}

	onOpen(): void {
		this.containerEl.addClass('moc-tree-top-modal');
		this.setTitle(t('modal.rename.title'));
		new Setting(this.contentEl).setName(t('modal.new_note.file_name')).addText((text) => {
			text.setValue(this.value).onChange((value) => {
				this.value = value;
			});
			window.setTimeout(() => {
				text.inputEl.focus();
				text.inputEl.select();
			}, 0);
		});
		new Setting(this.contentEl).addButton((button) =>
			button
				.setButtonText(t('modal.rename.save'))
				.setCta()
				.onClick(() => void this.submit()),
		);
		this.scope.register([], 'Enter', (event) => {
			event.preventDefault();
			void this.submit();
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}

	/** Show a problem below the field; the dialog stays open. */
	private show_error(text: string): void {
		this.contentEl.querySelector('.moc-tree-modal-error')?.remove();
		this.contentEl.createDiv({ cls: 'moc-tree-modal-error', text });
	}

	/** Validate the name and rename; Obsidian updates links to the file (also in structure lists). */
	private async submit(): Promise<void> {
		const name = sanitize_file_name(this.value);
		if (name === '') {
			this.show_error(t('modal.new_note.file_name_invalid'));
			return;
		}
		const folder = this.file.parent?.path ?? '';
		const file_name = this.file.extension === '' ? name : `${name}.${this.file.extension}`;
		const path = folder === '' || folder === '/' ? file_name : `${folder}/${file_name}`;
		if (path === this.file.path) {
			this.close();
			return;
		}
		if (this.app.vault.getAbstractFileByPath(path)) {
			this.show_error(t('modal.rename.taken'));
			return;
		}
		this.close();
		await this.app.fileManager.renameFile(this.file, path);
	}
}
