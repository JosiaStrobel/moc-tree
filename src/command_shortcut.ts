import { type App, type Command, getIcon, Notice } from 'obsidian';
import { t } from './i18n';

/**
 * Part of the undocumented `app.commands` used for shortcut notes. Each member is optional,
 * so a changed API leads to the fallback (shortcuts behave like normal notes) instead of errors.
 */
interface CommandsApi {
	commands?: Record<string, Command>;
	findCommand?: (id: string) => Command | undefined;
	executeCommandById?: (id: string) => boolean;
	listCommands?: () => Command[];
}

/** Generic shortcut icon for commands without their own; names differ between Obsidian versions. */
const SHORTCUT_ICONS = ['square-arrow-out-up-right', 'square-arrow-up-right', 'arrow-up-right-square', 'external-link'];

/** How a shortcut row is shown. */
export interface ShortcutState {
	icon: string;
	/** True if the command does not exist here (plugin off, desktop-only, API missing). */
	missing: boolean;
}

/** The internal command registry, or null if it is not available in this Obsidian version. */
function commands_api(app: App): CommandsApi | null {
	// `commands` is internal and not in the type definitions.
	const api = (app as App & { commands?: CommandsApi }).commands;
	return api && typeof api.executeCommandById === 'function' ? api : null;
}

/** True if commands can be listed and run, so shortcuts can be created. */
export function can_create_shortcuts(app: App): boolean {
	const api = commands_api(app);
	return api !== null && typeof api.listCommands === 'function';
}

/** All commands for the shortcut picker; empty without API. */
export function list_commands(app: App): Command[] {
	return commands_api(app)?.listCommands?.() ?? [];
}

/** The command with this id, or null if it is not registered (or the API is missing). */
export function find_command(app: App, id: string): Command | null {
	const api = commands_api(app);
	if (!api) return null;
	return (typeof api.findCommand === 'function' ? api.findCommand(id) : api.commands?.[id]) ?? null;
}

/** First available generic shortcut icon. */
function fallback_icon(): string {
	return SHORTCUT_ICONS.find((name) => getIcon(name) !== null) ?? 'link';
}

/** Icon and availability of a shortcut row: the command's icon if it has a valid one. */
export function shortcut_state(app: App, id: string): ShortcutState {
	const command = find_command(app, id);
	const icon = command?.icon && getIcon(command.icon) !== null ? command.icon : fallback_icon();
	return { icon, missing: command === null };
}

/** Run the command of a shortcut; if that is not possible, explain and open the note instead. */
export function run_shortcut(app: App, id: string, open_note: () => void): void {
	const api = commands_api(app);
	let done = false;
	try {
		done = api !== null && find_command(app, id) !== null && (api.executeCommandById?.(id) ?? false);
	} catch (error) {
		console.error(`moc-tree: running command ${id} failed`, error);
	}
	if (done) return;
	new Notice(t('notice.shortcut_missing', { id }));
	open_note();
}
