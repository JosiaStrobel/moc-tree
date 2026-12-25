import type { MenuItem } from 'obsidian';
import { describe, expect, it, vi } from 'vitest';
import { type ItemCallback, MenuRecorder, type MenuRow, record_menu_item } from './menu_model';

/** Item callback with a title and optionally a section. */
const titled =
	(title: string, section?: string): ItemCallback =>
	(item) => {
		item.setTitle(title);
		if (section !== undefined) item.setSection(section);
	};

/** Rows as short text: titles, "-" for lines, "Group(a,b)" for groups. */
const outline = (rows: MenuRow[]): string[] =>
	rows.map((row) => {
		if (row.kind === 'separator') return '-';
		if (row.kind === 'group') return `${row.title}(${outline(row.rows).join(',')})`;
		return typeof row.entry.title === 'string' ? row.entry.title : '(fragment)';
	});

describe('record_menu_item', () => {
	it('records everything the callback sets', () => {
		const on_click = vi.fn();
		const entry = record_menu_item((item) =>
			item
				.setTitle('Delete')
				.setIcon('trash-2')
				.setSection('danger')
				.setChecked(true)
				.setDisabled(true)
				.setWarning(true)
				.setIsLabel(true)
				.onClick(on_click),
		);
		expect(entry).toEqual({
			title: 'Delete',
			icon: 'trash-2',
			section: 'danger',
			checked: true,
			disabled: true,
			warning: true,
			is_label: true,
			classes: [],
			tooltip: null,
			on_click,
		});
		expect(on_click).not.toHaveBeenCalled();
	});

	it('uses the defaults of a plain item', () => {
		const entry = record_menu_item((item) => item.setTitle('Open').setChecked(null));
		expect(entry).toMatchObject({ icon: null, section: '', checked: false, disabled: false, on_click: null });
	});

	it('records classes added to the element', () => {
		const entry = record_menu_item((item) => {
			(item as MenuItem & { dom?: { addClass(cls: string): void } }).dom?.addClass('accent');
			item.setTitle('Put here');
		});
		expect(entry?.classes).toEqual(['accent']);
	});

	it('records the tooltip', () => {
		const entry = record_menu_item((item) => {
			item.setTitle('Color');
			(item as MenuItem & { record_tooltip(text: string): void }).record_tooltip('Color of the branch');
		});
		expect(entry?.tooltip).toBe('Color of the branch');
	});

	it('rejects items with a submenu but runs their callback to the end', () => {
		const reached = vi.fn();
		const entry = record_menu_item((item) => {
			const submenu = (item.setTitle('More') as MenuItem & { setSubmenu(): MenuRecorderLike }).setSubmenu();
			submenu.addItem((sub) => sub.setTitle('Inner'));
			reached();
		});
		expect(entry).toBeNull();
		expect(reached).toHaveBeenCalled();
	});

	it('rejects items without title and failing callbacks', () => {
		expect(record_menu_item((item) => item.setIcon('file'))).toBeNull();
		expect(
			record_menu_item(() => {
				throw new Error('broken');
			}),
		).toBeNull();
	});

	it('accepts async callbacks that return the item', async () => {
		const callback = vi.fn(async (item: MenuItem) => item.setTitle('Async'));
		expect(record_menu_item(callback)?.title).toBe('Async');
		await callback.mock.results[0]?.value;
	});
});

interface MenuRecorderLike {
	addItem(callback: ItemCallback): unknown;
}

describe('MenuRecorder', () => {
	it('sorts items into groups in the order the sections appear', () => {
		const menu = new MenuRecorder();
		menu.set_group('move', { title: 'Move', icon: 'arrow-up-down' });
		menu.set_group('new', { title: 'New', icon: 'plus' });
		menu.add_item(titled('Put here', 'put'));
		menu.add_item(titled('Note', 'new'));
		menu.add_item(titled('Up', 'move'));
		menu.add_item(titled('Folder', 'new'));
		menu.add_item(titled('Transcribe'));
		expect(outline(menu.rows())).toEqual(['Put here', '-', 'New(Note,Folder)', 'Move(Up)', '-', 'Transcribe']);
		expect(menu.incomplete).toBe(false);
	});

	it('leaves out empty groups', () => {
		const menu = new MenuRecorder();
		menu.set_group('new', { title: 'New', icon: 'plus' });
		menu.add_item(titled('Open'));
		expect(outline(menu.rows())).toEqual(['Open']);
	});

	it('keeps own separators but no leading, trailing or double ones', () => {
		const menu = new MenuRecorder();
		menu.add_separator();
		menu.add_item(titled('Red'));
		menu.add_separator();
		menu.add_separator();
		menu.add_item(titled('None'));
		menu.add_separator();
		expect(outline(menu.rows())).toEqual(['Red', '-', 'None']);
	});

	it('is empty without items', () => {
		const menu = new MenuRecorder();
		menu.add_separator();
		expect(menu.rows()).toEqual([]);
	});

	it('leaves out items it cannot record and reports them', () => {
		const menu = new MenuRecorder();
		menu.add_item(titled('Open'));
		menu.add_item((item) => (item.setTitle('Sub') as MenuItem & { setSubmenu(): unknown }).setSubmenu());
		expect(outline(menu.rows())).toEqual(['Open']);
		expect(menu.incomplete).toBe(true);
	});
});
