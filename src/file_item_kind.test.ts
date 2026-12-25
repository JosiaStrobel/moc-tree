import { describe, expect, it } from 'vitest';
import { file_item_kind } from './file_item_kind';

describe('file_item_kind', () => {
	it('hides the core items the sidebar offers itself (Obsidian 1.16)', () => {
		expect(file_item_kind('file', 'open')).toBe('hidden');
		expect(file_item_kind('file-plus', 'open')).toBe('hidden');
		expect(file_item_kind('picture-in-picture-2', 'open')).toBe('hidden');
		expect(file_item_kind('edit-3', 'action')).toBe('hidden');
		expect(file_item_kind('folder-tree', 'action')).toBe('hidden');
		expect(file_item_kind('bookmark', 'action')).toBe('hidden');
		expect(file_item_kind('trash-2', 'danger')).toBe('hidden');
	});

	it('hides the file name on top of phone menus', () => {
		expect(file_item_kind(null, 'title')).toBe('hidden');
	});

	it('keeps items of other plugins with the same icons', () => {
		expect(file_item_kind('trash-2', null)).toBe('other');
		expect(file_item_kind('edit-3', 'custom')).toBe('other');
		expect(file_item_kind('file-plus', null)).toBe('other');
		expect(file_item_kind(null, null)).toBe('other');
	});

	it('finds "Reveal file in navigation" in its old and new section', () => {
		expect(file_item_kind('folder-open', 'view')).toBe('reveal');
		expect(file_item_kind('folder-open', 'system')).toBe('reveal');
		expect(file_item_kind('folder-open', null)).toBe('other');
	});

	it('sorts system and copy items', () => {
		expect(file_item_kind('arrow-up-right', 'system')).toBe('system');
		expect(file_item_kind('link', 'info.copy')).toBe('copy');
		expect(file_item_kind('separator-vertical', 'open')).toBe('other');
	});
});
