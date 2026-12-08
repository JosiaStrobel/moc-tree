import { type App, type Command, FuzzySuggestModal, type TFile } from 'obsidian';
import { list_commands } from './command_shortcut';
import { ask_new_note, create_and_open } from './create_note';
import { t } from './i18n';
import { COMMAND_KEY, command_title } from './note_command';
import type { PluginSettings } from './settings';

/** Fuzzy picker over all registered commands. */
class CommandSuggestModal extends FuzzySuggestModal<Command> {
	constructor(
		app: App,
		private readonly on_choose: (command: Command) => void,
	) {
		super(app);
		this.setPlaceholder(t('modal.command.placeholder'));
	}

	getItems(): Command[] {
		return list_commands(this.app);
	}

	getItemText(command: Command): string {
		return command.name;
	}

	onChooseItem(command: Command): void {
		this.on_choose(command);
	}
}

/**
 * Pick a command, then ask for the note like "New note" (title proposed from the command name)
 * and create a shortcut note with `moc-command`. With `parent`, it is appended to that folder.
 */
export function open_new_shortcut_dialog(app: App, settings: PluginSettings, parent: TFile | null = null): void {
	new CommandSuggestModal(app, (command) => {
		void (async () => {
			const input = await ask_new_note(app, settings, false, command_title(command.name));
			if (input) await create_and_open(app, settings, false, input, parent, [[COMMAND_KEY, command.id]]);
		})();
	}).open();
}
