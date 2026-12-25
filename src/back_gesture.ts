/**
 * Android's back gesture for parts of the sidebar. Obsidian offers plugins no hook: without an open
 * menu or dialog it calls the undocumented `Workspace.collapseOpenDrawer` (1.16.2), which returns
 * true if a drawer was closed. Without that method the gesture keeps closing the sidebar, as it does with
 * "Native interface" on: the phone sidebar is a window of its own then and closes another way.
 */
import type { Workspace, WorkspaceLeaf } from 'obsidian';

/**
 * Let `handler` run before the method `name` of `target`; if it returns true, the method is
 * skipped and returns true. Returns the undo; a missing method is left alone.
 */
export function intercept_method(target: object, name: string, handler: () => boolean): () => void {
	const methods = target as Record<string, unknown>;
	const original = methods[name];
	if (typeof original !== 'function') return () => {};
	const was_own = Object.prototype.hasOwnProperty.call(target, name);
	let active = true;
	const wrapper = function (this: unknown, ...args: unknown[]): unknown {
		if (active && handler()) return true;
		return original.apply(this, args) as unknown;
	};
	methods[name] = wrapper;
	return () => {
		active = false;
		// Wrapped again by someone else meanwhile: stay in the chain, but only pass calls on.
		if (methods[name] !== wrapper) return;
		if (was_own) methods[name] = original;
		else delete methods[name];
	};
}

/** True if `leaf` is what the user sees: its drawer is open, or no drawer covers the main area. */
function is_in_front(workspace: Workspace, leaf: WorkspaceLeaf): boolean {
	const root = leaf.getRoot();
	const drawers = [workspace.leftSplit, workspace.rightSplit];
	const own = drawers.find((drawer) => drawer === root);
	if (!leaf.view.containerEl.isShown()) return false;
	return own ? !own.collapsed : drawers.every((drawer) => drawer.collapsed);
}

/** Offer back gestures to `handler` while `leaf` is visible; returns the undo. */
export function on_back_gesture(workspace: Workspace, leaf: WorkspaceLeaf, handler: () => boolean): () => void {
	return intercept_method(workspace, 'collapseOpenDrawer', () => is_in_front(workspace, leaf) && handler());
}
