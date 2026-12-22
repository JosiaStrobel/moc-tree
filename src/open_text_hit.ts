/**
 * Open a note at the place a text search hit stands: in the editor the hit is selected and
 * scrolled to the middle, in reading view only scrolled to its line.
 */
import { type App, MarkdownView, type PaneType, Platform, type TFile } from 'obsidian';
import { text_hit_position } from './text_hit';

/** Open the file (new tab if asked) at the hit of the search terms, or at the top without one. */
export async function open_text_hit(app: App, file: TFile, terms: readonly string[], new_tab: PaneType | boolean): Promise<void> {
	const hit = text_hit_position(await app.vault.cachedRead(file), terms);
	const leaf = app.workspace.getLeaf(new_tab);
	if (!hit) {
		await leaf.openFile(file);
		return;
	}
	await leaf.openFile(file, { active: true, eState: { line: hit.from.line } });
	const view = leaf.view;
	if (!(view instanceof MarkdownView)) return;
	if (view.getMode() === 'preview') {
		view.previewMode.applyScroll(hit.from.line);
		return;
	}
	const editor = view.editor;
	// Focus shows the selection clearly; on mobile it would also open the keyboard.
	if (!Platform.isMobile) editor.focus();
	editor.setSelection(hit.from, hit.to);
	editor.scrollIntoView({ from: hit.from, to: hit.to }, true);
}
