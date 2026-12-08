import { describe, expect, it } from 'vitest';
import { can_embed, read_note_folder, renamed_folder } from './note_folder';

describe('read_note_folder', () => {
	it('reads and cleans the folder path', () => {
		expect(read_note_folder({ 'moc-folder': ' Bibel/Texte/ ' })).toBe('Bibel/Texte');
	});

	it('ignores missing, empty and non-string values', () => {
		expect(read_note_folder(undefined)).toBeNull();
		expect(read_note_folder({ 'moc-folder': '  ' })).toBeNull();
		expect(read_note_folder({ 'moc-folder': '/' })).toBeNull();
		expect(read_note_folder({ 'moc-folder': ['Bibel'] })).toBeNull();
	});
});

describe('can_embed', () => {
	const managed = ['Zettel', 'Projekte/MOC'];

	it('accepts folders apart from the managed ones', () => {
		expect(can_embed('Bibel', managed)).toBe(true);
		expect(can_embed('Projekte/Medien', managed)).toBe(true);
		expect(can_embed('Zettelkasten', managed)).toBe(true);
	});

	it('refuses managed folders, their subfolders and folders containing them', () => {
		expect(can_embed('Zettel', managed)).toBe(false);
		expect(can_embed('Zettel/Alt', managed)).toBe(false);
		expect(can_embed('Projekte', managed)).toBe(false);
	});

	it('refuses everything when the whole vault is managed, and the vault root', () => {
		expect(can_embed('Bibel', [''])).toBe(false);
		expect(can_embed('', managed)).toBe(false);
	});
});

describe('renamed_folder', () => {
	it('follows the folder itself and its parents', () => {
		expect(renamed_folder('media', 'media', 'Medien')).toBe('Medien');
		expect(renamed_folder('Archiv/media/2026', 'Archiv/media', 'Medien')).toBe('Medien/2026');
	});

	it('ignores other folders, also with the same prefix', () => {
		expect(renamed_folder('media-alt', 'media', 'Medien')).toBeNull();
		expect(renamed_folder('Journal', 'media', 'Medien')).toBeNull();
	});
});
