/** Shortcut notes: `moc-command` names an Obsidian command run instead of opening the note (no Obsidian dependency). */

/** Frontmatter property of a normal note that turns it into a shortcut. */
export const COMMAND_KEY = 'moc-command';

/** The `moc-command` value (trimmed) if it is a non-empty string, else null. */
export function read_note_command(frontmatter: Record<string, unknown> | undefined): string | null {
	const value = frontmatter?.[COMMAND_KEY];
	if (typeof value !== 'string') return null;
	const id = value.trim();
	return id === '' ? null : id;
}

/** Command name without the plugin prefix (`Bible: Open reader` → `Open reader`), as title proposal. */
export function command_title(name: string): string {
	const split = name.indexOf(': ');
	const rest = split < 0 ? name : name.slice(split + 2).trim();
	return rest === '' ? name.trim() : rest;
}
