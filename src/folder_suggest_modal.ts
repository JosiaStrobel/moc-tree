import { type App, FuzzySuggestModal, type TFolder } from 'obsidian';
import { t } from './i18n';

/** Fuzzy picker over all vault folders except the root, optionally filtered. */
export class FolderSuggestModal extends FuzzySuggestModal<TFolder> {
	constructor(
		app: App,
		private readonly on_choose: (folder: TFolder) => void,
		private readonly accept: (folder: TFolder) => boolean = () => true,
	) {
		super(app);
		this.setPlaceholder(t('modal.folder.placeholder'));
	}

	getItems(): TFolder[] {
		return this.app.vault.getAllFolders(false).filter(this.accept);
	}

	getItemText(folder: TFolder): string {
		return folder.path;
	}

	onChooseItem(folder: TFolder): void {
		this.on_choose(folder);
	}
}
