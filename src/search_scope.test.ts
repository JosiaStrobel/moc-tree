import { describe, expect, it } from 'vitest';
import { ancestors_of, branch_paths, rename_scope, scope_area, scope_name, scoped_ancestors } from './search_scope';
import { build_structure_index, type NoteInput } from './structure_index';

/** Managed note input; `kids` makes it a folder, `dir` puts it in a real folder. */
function note(path: string, kids?: string[], trashed = false): NoteInput {
	return {
		path,
		basename: path,
		title: path,
		aliases: [],
		managed: true,
		trashed,
		has_body: false,
		children: kids?.map((kid) => ({ link: kid, path: kid })) ?? null,
	};
}

// top ─ a ─ b ─ x      other ─ x      a ─ c (cycle back to a)      a ─ t (trashed) ─ u
const index = build_structure_index([
	note('top', ['a']),
	note('a', ['b', 'c', 't']),
	note('b', ['x']),
	note('c', ['a']),
	note('t', ['u'], true),
	note('u'),
	note('other', ['x']),
	note('x'),
	note('Bibel/y'),
]);

describe('branch_paths', () => {
	it('collects every note below at any depth, without itself, cycles or trash', () => {
		expect([...branch_paths(index, 'a')].sort()).toEqual(['b', 'c', 'x']);
		expect([...branch_paths(index, 'x')]).toEqual([]);
	});
});

describe('ancestors_of', () => {
	it('follows all parents, or only those inside a set', () => {
		expect([...ancestors_of(index, ['x'])].sort()).toEqual(['a', 'b', 'c', 'other', 'top']);
		expect([...ancestors_of(index, ['x'], new Set(['a', 'b']))].sort()).toEqual(['a', 'b']);
	});
});

describe('scope_area and scoped_ancestors', () => {
	it('opens a folder note branch only inside it, plus the way down to it', () => {
		const area = scope_area(index, { kind: 'moc', path: 'b' });
		expect(area.contains('x')).toBe(true);
		expect(area.contains('a')).toBe(false);
		expect([...scoped_ancestors(index, new Set(['x']), area)].sort()).toEqual(['a', 'b', 'c', 'top']);
		expect(scoped_ancestors(index, new Set(), area).size).toBe(0);
	});

	it('limits a real folder by file path and opens every way to the hits', () => {
		const area = scope_area(index, { kind: 'folder', path: 'Bibel' });
		expect(area.contains('Bibel/y')).toBe(true);
		expect(area.contains('x')).toBe(false);
		expect([...scoped_ancestors(index, new Set(['x']), area)].sort()).toEqual(['a', 'b', 'c', 'other', 'top']);
	});

	it('keeps embeds and real folders apart by scope kind', () => {
		const moc = scope_area(index, { kind: 'moc', path: 'a' });
		expect([moc.embed('b'), moc.embed('other'), moc.file('Medien/x.png'), moc.section]).toEqual([true, false, true, false]);
		const folder = scope_area(index, { kind: 'folder', path: 'Bibel' });
		expect([folder.embed('other'), folder.file('Bibel/1.md'), folder.file('Medien/x.png'), folder.section]).toEqual([
			true,
			true,
			false,
			true,
		]);
	});
});

describe('scope_name and rename_scope', () => {
	it('names folder notes by title and real folders by their last part', () => {
		expect(scope_name(index, { kind: 'moc', path: 'a' })).toBe('a');
		expect(scope_name(index, { kind: 'folder', path: 'Bibel/AT' })).toBe('AT');
	});

	it('follows renamed notes and parent folders', () => {
		const scope = { kind: 'folder', path: 'Bibel/AT' } as const;
		expect(rename_scope(scope, 'Bibel', 'Schrift')).toEqual({ kind: 'folder', path: 'Schrift/AT' });
		expect(rename_scope({ kind: 'moc', path: 'a.md' }, 'a.md', 'b.md')).toEqual({ kind: 'moc', path: 'b.md' });
		expect(rename_scope(scope, 'Andere', 'X')).toBe(scope);
	});
});
