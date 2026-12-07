import { describe, expect, it } from 'vitest';
import { command_title, read_note_command } from './note_command';

describe('read_note_command', () => {
	it('reads a trimmed command id', () => {
		expect(read_note_command({ 'moc-command': ' bible-annotating:open-reader ' })).toBe('bible-annotating:open-reader');
	});

	it('ignores missing, empty and non-string values', () => {
		expect(read_note_command(undefined)).toBeNull();
		expect(read_note_command({})).toBeNull();
		expect(read_note_command({ 'moc-command': '  ' })).toBeNull();
		expect(read_note_command({ 'moc-command': 42 })).toBeNull();
		expect(read_note_command({ 'moc-command': ['a'] })).toBeNull();
	});
});

describe('command_title', () => {
	it('strips the plugin prefix', () => {
		expect(command_title('Bible Annotating: Open reader')).toBe('Open reader');
	});

	it('keeps names without prefix', () => {
		expect(command_title('Toggle bold')).toBe('Toggle bold');
	});

	it('keeps further colons after the first one', () => {
		expect(command_title('Plugin: Mode: fast')).toBe('Mode: fast');
	});

	it('falls back to the whole name if nothing follows the prefix', () => {
		expect(command_title('Plugin: ')).toBe('Plugin:');
	});
});
