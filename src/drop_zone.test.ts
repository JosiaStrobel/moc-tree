import { describe, expect, it } from 'vitest';
import { drop_zone } from './drop_zone';

describe('drop_zone', () => {
	it('splits notes in half, gaps included', () => {
		expect(drop_zone(-0.1, false)).toBe('before');
		expect(drop_zone(0.49, false)).toBe('before');
		expect(drop_zone(0.5, false)).toBe('after');
		expect(drop_zone(1.1, false)).toBe('after');
	});

	it('gives folders wide edges and a middle for into', () => {
		expect(drop_zone(-0.1, true)).toBe('before');
		expect(drop_zone(0.29, true)).toBe('before');
		expect(drop_zone(0.5, true)).toBe('into');
		expect(drop_zone(0.71, true)).toBe('after');
		expect(drop_zone(1.1, true)).toBe('after');
	});
});
