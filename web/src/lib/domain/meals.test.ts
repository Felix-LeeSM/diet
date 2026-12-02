import { describe, expect, it } from 'vitest';
import { createInitialBreakfastItems, makeMeals } from './fixtures';
import { computeBreakfastKcal, hasMealPhoto, mealSubline } from './meals';

describe('식사 계산 및 표시 규칙', () => {
	it('음식 g 수정을 하면 아침 kcal 합계를 즉시 재계산한다', () => {
		const items = createInitialBreakfastItems();
		expect(computeBreakfastKcal(items)).toBe(620);
		items[1].g = 200;
		expect(computeBreakfastKcal(items)).toBe(678);
	});

	it('사진이 비어 있어도 분석 상태라면 글 기록으로 처리한다', () => {
		const [, , , snack] = makeMeals('analyzed', 'analyzed', 'analyzed', 'analyzed');
		expect(hasMealPhoto(snack)).toBe(false);
		expect(mealSubline(snack)).toContain('그릭요거트');
	});
});
