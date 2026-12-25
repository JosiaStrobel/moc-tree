import { describe, expect, it } from 'vitest';
import { intercept_method } from './back_gesture';

class Target {
	calls = 0;
	collapse(): boolean {
		this.calls++;
		return false;
	}
}

describe('intercept_method', () => {
	it('skips the method only if the handler took the call', () => {
		const target = new Target();
		let handled = true;
		intercept_method(target, 'collapse', () => handled);
		expect(target.collapse()).toBe(true);
		expect(target.calls).toBe(0);
		handled = false;
		expect(target.collapse()).toBe(false);
		expect(target.calls).toBe(1);
	});

	it('restores the method of the prototype', () => {
		const target = new Target();
		const undo = intercept_method(target, 'collapse', () => true);
		undo();
		expect(Object.prototype.hasOwnProperty.call(target, 'collapse')).toBe(false);
		expect(target.collapse()).toBe(false);
	});

	it('can be undone in any order', () => {
		const target = new Target();
		const undo_first = intercept_method(target, 'collapse', () => true);
		const undo_second = intercept_method(target, 'collapse', () => false);
		undo_first();
		expect(target.collapse()).toBe(false);
		undo_second();
		expect(target.collapse()).toBe(false);
		expect(target.calls).toBe(2);
	});

	it('leaves a missing method alone', () => {
		const target = {};
		intercept_method(target, 'collapse', () => true)();
		expect(target).toEqual({});
	});
});
