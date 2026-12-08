import { describe, expect, it } from 'vitest';
import { build_structure_index, child_entries, is_within, type NoteInput } from './structure_index';

/** Build a note input; `kids` lists child paths (`!name` = dead link). */
function note(path: string, title: string | null, kids?: string[], managed = true, trashed = false): NoteInput {
	const basename = path.replace(/^.*\//, '').replace(/\.md$/, '');
	const children =
		kids?.map((kid) =>
			kid.startsWith('!') ? { link: kid.slice(1), path: null } : { link: kid, path: kid },
		) ?? null;
	return { path, basename, title, aliases: [], managed, children, trashed, has_body: false };
}

describe('build_structure_index', () => {
	it('finds roots, sorted by title', () => {
		const index = build_structure_index([
			note('z.md', 'Zoologie', []),
			note('p.md', 'Physik', ['o.md']),
			note('o.md', 'Optik', []),
		]);
		expect(index.roots).toEqual(['p.md', 'z.md']);
	});

	it('lists managed normal notes without parent as orphans', () => {
		const index = build_structure_index([
			note('p.md', 'Physik', ['a.md']),
			note('a.md', 'A'),
			note('b.md', 'B'),
			note('x.md', 'X', undefined, false),
		]);
		expect(index.orphans).toEqual(['b.md']);
	});

	it('counts distinct parents and merges duplicate links', () => {
		const index = build_structure_index([
			note('p.md', 'Physik', ['a.md', 'a.md']),
			note('m.md', 'Mathe', ['a.md']),
			note('a.md', 'A'),
		]);
		expect(index.parents.get('a.md')).toEqual(['p.md', 'm.md']);
		expect(index.children.get('p.md')).toHaveLength(1);
	});

	it('keeps MOCs that only hang in a cycle visible', () => {
		const index = build_structure_index([
			note('a.md', 'A', ['b.md']),
			note('b.md', 'B', ['a.md', 'n.md']),
			note('n.md', 'N'),
		]);
		expect(index.roots).toEqual(['a.md']);
		expect(index.orphans).toEqual([]);
	});

	it('shows a note whose only parent is an unreachable outside MOC as orphan', () => {
		const index = build_structure_index([
			note('x.md', 'X', ['a.md'], false),
			note('a.md', 'A'),
		]);
		expect(index.roots).toEqual([]);
		expect(index.orphans).toEqual(['a.md']);
	});
});

describe('trash', () => {
	const index = build_structure_index([
		note('p.md', 'Physik', ['o.md', 'a.md']),
		note('o.md', 'Optik', ['l.md', 'b.md', 'x.md'], true, true),
		note('l.md', 'Linsen'),
		note('b.md', 'B', undefined, true, true),
		note('x.md', 'X'),
		note('m.md', 'Mathe', ['x.md']),
		note('a.md', 'A'),
		note('t.md', 'T', [], true, true),
		note('w.md', 'W', undefined, true, true),
	]);

	it('hides trashed notes and their exclusive children from tree and orphans', () => {
		expect(index.roots).toEqual(['m.md', 'p.md']);
		expect(index.orphans).toEqual([]);
		expect([...index.in_trash].sort()).toEqual(['b.md', 'l.md', 'o.md', 't.md', 'w.md']);
		expect(child_entries(index, 'p.md', new Set(['p.md'])).map((row) => row.path)).toEqual(['a.md']);
	});

	it('lists trashed notes not below another trashed note, with their children', () => {
		expect(index.trash).toEqual(['o.md', 't.md', 'w.md']);
		expect(child_entries(index, 'o.md', new Set(['o.md']), true).map((row) => row.path)).toEqual([
			'l.md',
			'b.md',
			'x.md',
		]);
	});

	it('keeps one entry per cycle of trashed folders', () => {
		const cycle = build_structure_index([
			note('a.md', 'A', ['b.md'], true, true),
			note('b.md', 'B', ['a.md'], true, true),
		]);
		expect(cycle.trash).toEqual(['a.md']);
		expect(cycle.roots).toEqual([]);
	});
});

describe('child_entries', () => {
	const index = build_structure_index([
		note('p.md', 'Physik', ['o.md', '!fehlt', 'x.md', 'a.md']),
		note('o.md', 'Optik', ['p.md']),
		note('x.md', 'Extern', undefined, false),
		note('a.md', null),
		note('m.md', 'Mathe', ['a.md']),
	]);

	it('describes children in list order', () => {
		const rows = child_entries(index, 'p.md', new Set(['p.md']));
		expect(rows.map((row) => [row.kind, row.name])).toEqual([
			['moc', 'Optik'],
			['dead', 'fehlt'],
			['note', 'Extern'],
			['note', 'a'],
		]);
		expect(rows[2]?.outside).toBe(true);
		expect(rows[3]?.missing_title).toBe(true);
		expect(rows[3]?.parent_count).toBe(2);
	});

	it('marks a child that is an ancestor as cycle', () => {
		const rows = child_entries(index, 'o.md', new Set(['p.md', 'o.md']));
		expect(rows.map((row) => row.kind)).toEqual(['cycle']);
	});
});

describe('is_within', () => {
	it('detects the folder itself and everything below it', () => {
		const index = build_structure_index([
			note('p.md', 'Physik', ['o.md']),
			note('o.md', 'Optik', ['l.md']),
			note('l.md', 'Linsen'),
			note('m.md', 'Mathe', []),
		]);
		expect(is_within(index, 'p.md', 'p.md')).toBe(true);
		expect(is_within(index, 'p.md', 'l.md')).toBe(true);
		expect(is_within(index, 'o.md', 'p.md')).toBe(false);
		expect(is_within(index, 'p.md', 'm.md')).toBe(false);
	});
});

describe('start MOC', () => {
	const notes = () => [
		note('s.md', 'Start', ['z.md', 'a.md', 'n.md']),
		note('z.md', 'Zoologie', []),
		note('a.md', 'Astronomie', []),
		note('m.md', 'Mathe', []),
		note('n.md', 'Notiz'),
	];

	it('puts the start MOC first and keeps the other roots sorted by name', () => {
		const index = build_structure_index(notes(), 's.md');
		expect(index.start).toBe('s.md');
		expect(index.roots).toEqual(['s.md', 'm.md']);
		expect(index.orphans).toEqual([]);
		expect(child_entries(index, 's.md', new Set(['s.md'])).map((entry) => entry.path)).toEqual([
			'z.md',
			'a.md',
			'n.md',
		]);
	});

	it('is off for an empty setting', () => {
		const index = build_structure_index(notes());
		expect(index.start).toBeNull();
		expect(index.roots).toEqual(['m.md', 's.md']);
	});

	it('falls back to sorted roots if the start MOC is unusable', () => {
		const cases: [NoteInput[], string][] = [
			[notes(), 'missing.md'],
			[notes(), 'n.md'],
			[[...notes().slice(1), note('s.md', 'Start', ['z.md'], false)], 's.md'],
			[[...notes().slice(1), note('s.md', 'Start', ['z.md'], true, true)], 's.md'],
		];
		for (const [inputs, start] of cases) expect(build_structure_index(inputs, start).start).toBeNull();
	});

	it('also stays at the top if it is filed in another folder', () => {
		const inputs = notes().map((input) => (input.path === 'm.md' ? note('m.md', 'Mathe', ['s.md']) : input));
		const index = build_structure_index(inputs, 's.md');
		expect(index.roots).toEqual(['s.md', 'm.md']);
		expect(index.parents.get('s.md')).toEqual(['m.md']);
	});
});

describe('branch colors', () => {
	const colored = (path: string, kids: string[], color: NoteInput['color']): NoteInput => ({ ...note(path, path, kids), color });

	it('keeps colors of top-level folders only', () => {
		const index = build_structure_index([colored('p.md', ['o.md', 'n.md'], 'blue'), colored('o.md', [], 'red'), colored('n.md', [], null)]);
		expect([...index.colors]).toEqual([['p.md', 'blue']]);
	});

	it('uses the children of the start MOC and other roots as top level', () => {
		const index = build_structure_index(
			[
				note('s.md', 'Start', ['a.md', 'b.md']),
				colored('a.md', [], 'green'),
				colored('b.md', ['c.md'], null),
				colored('c.md', [], 'pink'),
				colored('r.md', [], 'cyan'),
			],
			's.md',
		);
		expect(new Map(index.colors)).toEqual(new Map([['a.md', 'green'], ['r.md', 'cyan']]));
	});

	it('ignores colors on notes and trashed folders', () => {
		const index = build_structure_index([
			note('s.md', 'Start', ['a.md', 'b.md']),
			{ ...note('a.md', 'A'), color: 'red' },
			{ ...note('b.md', 'B', [], true, true), color: 'red' },
		], 's.md');
		expect(index.colors.size).toBe(0);
	});
});

describe('shortcut notes', () => {
	it('passes the command of normal notes and ignores it on folders', () => {
		const index = build_structure_index([
			{ ...note('p.md', 'P', ['s.md', 'f.md']), command: 'x:folder' },
			{ ...note('s.md', 'S'), command: 'bible:open-reader' },
			{ ...note('f.md', 'F', []), command: 'x:ignored' },
		]);
		const entries = child_entries(index, 'p.md', new Set(['p.md']));
		expect(entries.map((entry) => entry.command)).toEqual(['bible:open-reader', null]);
	});
});

describe('embedded folders', () => {
	it('turns normal notes with a folder into embeds and ignores the folder on MOCs', () => {
		const index = build_structure_index([
			note('p.md', 'P', ['e.md', 'f.md', 'n.md']),
			{ ...note('e.md', 'E'), folder: 'Bibel', command: 'x:ignored' },
			{ ...note('f.md', 'F', []), folder: 'Medien' },
			note('n.md', 'N'),
		]);
		const entries = child_entries(index, 'p.md', new Set(['p.md']));
		expect(entries.map((entry) => [entry.kind, entry.folder, entry.command])).toEqual([
			['embed', 'Bibel', null],
			['moc', null, null],
			['note', null, null],
		]);
	});
});

describe('attachments', () => {
	it('shows files other than notes without title or outside marker', () => {
		const pdf: NoteInput = {
			path: 'media/Plan.pdf',
			basename: 'Plan.pdf',
			title: null,
			aliases: [],
			managed: false,
			children: null,
			trashed: false,
			has_body: false,
			attachment: true,
		};
		const index = build_structure_index([note('p.md', 'P', ['media/Plan.pdf']), pdf]);
		const [entry] = child_entries(index, 'p.md', new Set(['p.md']));
		expect(entry).toMatchObject({ kind: 'note', name: 'Plan.pdf', outside: false, missing_title: false });
		expect(index.orphans).toEqual([]);
	});
});
