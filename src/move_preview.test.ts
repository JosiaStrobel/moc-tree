import { describe, expect, it } from 'vitest';
import { preview_move } from './move_preview';
import { build_structure_index, type NoteInput, type StructureIndex } from './structure_index';

/** Note input; `kids` makes it a folder. */
function note(path: string, kids?: string[]): NoteInput {
	const children = kids?.map((kid) => ({ link: kid, path: kid })) ?? null;
	return { path, basename: path, title: path, aliases: [], managed: true, children, trashed: false, has_body: false };
}

const INDEX = build_structure_index([note('p', ['a', 'b', 'c']), note('q', ['a']), note('a'), note('b'), note('c'), note('o')]);
const kids = (index: StructureIndex | null, path: string) => index?.children.get(path)?.map((child) => child.path);

describe('preview_move', () => {
	it('reorders inside a folder', () => {
		const down = { path: 'a', from: 'p', to: 'p', anchor: { path: 'b', after: true }, copy: false };
		expect(kids(preview_move(INDEX, down, ''), 'p')).toEqual(['b', 'a', 'c']);
		const up = { path: 'c', from: 'p', to: 'p', anchor: { path: 'b', after: false }, copy: false };
		expect(kids(preview_move(INDEX, up, ''), 'p')).toEqual(['a', 'c', 'b']);
	});

	it('moves and copies to the end of another folder', () => {
		const move = { path: 'b', from: 'p', to: 'q', anchor: null, copy: false };
		const moved = preview_move(INDEX, move, '');
		expect(kids(moved, 'p')).toEqual(['a', 'c']);
		expect(kids(moved, 'q')).toEqual(['a', 'b']);
		const copied = preview_move(INDEX, { ...move, copy: true }, '');
		expect(kids(copied, 'p')).toEqual(['a', 'b', 'c']);
		expect(copied?.parents.get('b')).toEqual(['p', 'q']);
	});

	it('turns removed entries into orphans and files orphans', () => {
		const removed = preview_move(INDEX, { path: 'b', from: 'p', to: null, anchor: null, copy: false }, '');
		expect(removed?.orphans).toEqual(['b', 'o']);
		const filed = preview_move(INDEX, { path: 'o', from: null, to: 'q', anchor: null, copy: false }, '');
		expect(filed?.orphans).toEqual([]);
	});

	it('leaves the given index unchanged and gives up on unknown notes', () => {
		expect(kids(INDEX, 'p')).toEqual(['a', 'b', 'c']);
		expect(preview_move(INDEX, { path: 'x', from: null, to: 'p', anchor: null, copy: false }, '')).toBeNull();
		expect(preview_move(INDEX, { path: 'a', from: null, to: 'o', anchor: null, copy: false }, '')).toBeNull();
	});
});
