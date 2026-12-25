import { describe, expect, it } from 'vitest';
import { scroll_delta } from './row_scroll';

const AREA = { top: 100, bottom: 400 };

describe('scroll_delta', () => {
	it('stays while the row and its margin are visible', () => {
		expect(scroll_delta({ top: 200, bottom: 230 }, AREA, 30)).toBe(0);
		expect(scroll_delta({ top: 130, bottom: 160 }, AREA, 30)).toBe(0);
		expect(scroll_delta({ top: 340, bottom: 370 }, AREA, 30)).toBe(0);
	});

	it('scrolls up for rows behind the header', () => {
		expect(scroll_delta({ top: 90, bottom: 120 }, AREA, 30)).toBe(-40);
	});

	it('scrolls down for rows behind the panel', () => {
		expect(scroll_delta({ top: 390, bottom: 420 }, AREA, 30)).toBe(50);
	});

	it('does not push the row behind the header in a very small area', () => {
		expect(scroll_delta({ top: 140, bottom: 170 }, { top: 100, bottom: 150 }, 30)).toBe(10);
	});
});
