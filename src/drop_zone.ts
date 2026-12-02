/** Where a row was hit while dragging. */
export type Zone = 'before' | 'after' | 'into';

/** Share of a folder row's height at the top and bottom that drops between rows. */
export const FOLDER_EDGE = 0.3;

/**
 * Zone for a pointer at `y` (0 = top, 1 = bottom of the row; values outside come from the
 * gap next to the row). Notes split in half; folders keep the middle for "into".
 */
export function drop_zone(y: number, is_folder: boolean): Zone {
	if (!is_folder) return y < 0.5 ? 'before' : 'after';
	if (y < FOLDER_EDGE) return 'before';
	return y > 1 - FOLDER_EDGE ? 'after' : 'into';
}
