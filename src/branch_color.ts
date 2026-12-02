/** Accent colors for top-level branches, read from `moc-color` (no Obsidian dependency). */

/** Frontmatter property of a top-level folder note that colors its branch. */
export const COLOR_KEY = 'moc-color';

/** Fixed palette; the names map to Obsidian's theme colors (`--color-red` …) in the stylesheet. */
export const BRANCH_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'] as const;

export type BranchColor = (typeof BRANCH_COLORS)[number];

/** CSS class that sets `--moc-tree-branch` for an element and everything inside. */
export function color_class(color: BranchColor): string {
	return `moc-tree-color-${color}`;
}

/** The `moc-color` value if it names a palette color (case and spaces ignored), else null. */
export function read_branch_color(frontmatter: Record<string, unknown> | undefined): BranchColor | null {
	const value = frontmatter?.[COLOR_KEY];
	if (typeof value !== 'string') return null;
	const name = value.trim().toLowerCase();
	return (BRANCH_COLORS as readonly string[]).includes(name) ? (name as BranchColor) : null;
}
