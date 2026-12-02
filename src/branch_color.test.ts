import { describe, expect, it } from 'vitest';
import { color_class, read_branch_color } from './branch_color';

describe('read_branch_color', () => {
	it('reads palette names', () => {
		expect(read_branch_color({ 'moc-color': 'blue' })).toBe('blue');
		expect(read_branch_color({ 'moc-color': ' Green ' })).toBe('green');
	});

	it('ignores missing, unknown and non-text values', () => {
		expect(read_branch_color(undefined)).toBeNull();
		expect(read_branch_color({})).toBeNull();
		expect(read_branch_color({ 'moc-color': 'blau' })).toBeNull();
		expect(read_branch_color({ 'moc-color': '#ff0000' })).toBeNull();
		expect(read_branch_color({ 'moc-color': ['red'] })).toBeNull();
		expect(read_branch_color({ 'moc-color': null })).toBeNull();
	});
});

describe('color_class', () => {
	it('builds the CSS class', () => {
		expect(color_class('cyan')).toBe('moc-tree-color-cyan');
	});
});
