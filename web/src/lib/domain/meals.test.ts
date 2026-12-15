import { describe, expect, it } from 'vitest';
import { createInitialBreakfastItems, makeMeals } from './fixtures';
import {
	acceptedPhotoCount,
	computeBreakfastKcal,
	estimateAddedFood,
	foodListSummary,
	hasMealPhoto,
	isAnalysisPending,
	itemNutrition,
	latestMealSlot,
	mealSubline,
	photoLimit,
	setItemGrams,
	setItemKcal,
	sumReadyItems
} from './meals';
import type { MealItem } from './types';

// 150g · 300kcal · 탄 20 · 단 30 · 지 10 → g당 2kcal, 탄 2/15, 단 1/5, 지 1/15
function baseItem(): MealItem {
	return {
		id: 'x',
		name: '테스트 음식',
		g: 150,
		aiG: 150,
		kcalPerG: 2,
		carbPerG: 20 / 150,
		protPerG: 30 / 150,
		fatPerG: 10 / 150,
		kcalEdited: false,
		pending: false
	};
}

describe('식사 계산 및 표시 규칙', () => {
	it('음식 g 수정을 하면 아침 kcal 합계를 즉시 재계산한다', () => {
		const items = createInitialBreakfastItems();
		expect(computeBreakfastKcal(items)).toBe(620);
		const edited = items.map((item, idx) => (idx === 1 ? setItemGrams(item, 200) : item));
		expect(computeBreakfastKcal(edited)).toBe(678);
	});

	it('사진이 비어 있어도 분석 상태라면 글 기록으로 처리한다', () => {
		const [, , , snack] = makeMeals('analyzed', 'analyzed', 'analyzed', 'analyzed');
		expect(hasMealPhoto(snack)).toBe(false);
		expect(mealSubline(snack)).toContain('그릭요거트');
	});
});

describe('음식 kcal 직접 수정', () => {
	it('kcal 을 고치면 탄단지를 같은 비율로 맞추고, 이후 g 수정은 고친 g당 kcal 을 쓴다', () => {
		// Given: 150g 300kcal 탄20 단30 지10
		const item = baseItem();

		// When: kcal 을 450 으로 고치면 (1.5배)
		const byKcal = setItemKcal(item, 450);

		// Then: 탄30 단45 지15, 직접 수정 표시
		expect(itemNutrition(byKcal)).toEqual({ kcal: 450, carb: 30, protein: 45, fat: 15 });
		expect(byKcal.kcalEdited).toBe(true);

		// When: 이어서 g 을 100 으로 고치면 (g당 3kcal 기준)
		const byGrams = setItemGrams(byKcal, 100);

		// Then: 300kcal 탄20 단30 지10, 원래 항목은 그대로
		expect(itemNutrition(byGrams)).toEqual({ kcal: 300, carb: 20, protein: 30, fat: 10 });
		expect(byGrams.kcalEdited).toBe(true);
		expect(itemNutrition(item)).toEqual({ kcal: 300, carb: 20, protein: 30, fat: 10 });
	});

	it('계산 중인 추가 음식은 합계에 넣지 않는다', () => {
		// Given: 300kcal 항목 하나와 계산 중인 항목 하나
		const ready = baseItem();
		const pending = { ...baseItem(), id: 'y', pending: true };

		// When
		const total = sumReadyItems([ready, pending]);

		// Then
		expect(total).toEqual({ kcal: 300, carb: 20, protein: 30, fat: 10 });
	});
});

describe('추가 음식 태그 추정 (프로토타입 키워드 표)', () => {
	it('이름의 낱말로 태그를 고르고, 김치처럼 표에 없으면 태그를 붙이지 않는다', () => {
		expect(estimateAddedFood('삶은 계란').tags).toEqual(['달걀/두부']);
		expect(estimateAddedFood('흰쌀밥 반 공기').tags).toEqual(['밥']);
		expect(estimateAddedFood('그릭 요거트').tags).toEqual(['유제품']);
		expect(estimateAddedFood('배추김치').tags).toEqual([]);
	});
});

describe('사진 장수 한도 (식사 0~2장, 간식 0~4장)', () => {
	it('간식은 4장, 다른 끼니는 2장까지 담는다', () => {
		expect(photoLimit('snack')).toBe(4);
		expect(photoLimit('breakfast')).toBe(2);
		expect(photoLimit('dinner')).toBe(2);
	});

	it.each([
		{ current: 0, picked: 2, limit: 2, accepted: 2 },
		{ current: 0, picked: 3, limit: 2, accepted: 2 },
		{ current: 1, picked: 3, limit: 2, accepted: 1 },
		{ current: 2, picked: 1, limit: 2, accepted: 0 },
		{ current: 3, picked: 5, limit: 4, accepted: 1 }
	])(
		'이미 $current장 + 새로 $picked장 (한도 $limit) → $accepted장',
		({ current, picked, limit, accepted }) => {
			expect(acceptedPhotoCount(current, picked, limit)).toBe(accepted);
		}
	);
});

describe('분석 전 정정 잠금 (대기·확인 필요·예산 보류)', () => {
	it.each([
		{ status: 'queued', pending: true },
		{ status: 'needs_confirmation', pending: true },
		{ status: 'budget_hold', pending: true },
		{ status: 'analyzed', pending: false },
		{ status: 'failed', pending: false },
		{ status: 'empty', pending: false }
	] as const)('$status → 잠금 $pending', ({ status, pending }) => {
		expect(isAnalysisPending(status)).toBe(pending);
	});
});

describe('접힌 음식 목록 한 줄', () => {
	it('아침 기본 3개는 312+232+76 = 620kcal', () => {
		expect(foodListSummary(createInitialBreakfastItems())).toBe('음식 3개 · 620kcal');
	});

	it('계산 중인 항목은 개수에는 들어가고 열량 합에서는 빠진다', () => {
		const items = [...createInitialBreakfastItems(), { ...baseItem(), id: 'p', pending: true }];
		expect(foodListSummary(items)).toBe('음식 4개 · 620kcal · 계산 중 1개');
	});
});

describe('latestMealSlot', () => {
	it.each([
		// 아침 08:30 분석 완료, 점심 12:40 계산 중, 저녁 19:15 계산 중, 간식 없음 → 저녁
		{
			case: '가장 늦은 기록',
			statuses: ['analyzed', 'queued', 'queued', 'empty'],
			times: [],
			want: 'dinner'
		},
		// 간식 15:30 은 점심 12:40 보다 늦다. 저녁은 기록 없음
		{
			case: '끼니 순서보다 시각',
			statuses: ['analyzed', 'analyzed', 'empty', 'analyzed'],
			times: [],
			want: 'snack'
		},
		// 점심과 간식이 모두 12:40 이면 뒤 끼니인 간식
		{
			case: '같은 시각은 뒤 끼니',
			statuses: ['analyzed', 'analyzed', 'empty', 'analyzed'],
			times: [[3, '12:40']],
			want: 'snack'
		},
		// 아침을 방금 다시 올렸으면 저녁 19:15 보다 늦다
		{
			case: '방금 올린 식사',
			statuses: ['queued', 'analyzed', 'analyzed', 'empty'],
			times: [[0, '방금']],
			want: 'breakfast'
		},
		{ case: '기록 없는 날', statuses: ['empty', 'empty', 'empty', 'empty'], times: [], want: null }
	] as const)('$case', ({ statuses, times, want }) => {
		// Given 고정 시각 아침 08:30 · 점심 12:40 · 저녁 19:15 · 간식 15:30
		const [b, l, d, sn] = statuses;
		const meals = makeMeals(b, l, d, sn);
		for (const [index, time] of times) {
			const meal = meals[index];
			if (!meal) {
				throw new Error('fixture index');
			}
			meal.time = time;
		}
		expect(latestMealSlot(meals)).toBe(want);
	});

	it('시각 형식이 아니면 숨기지 않고 알린다', () => {
		const meals = makeMeals('analyzed', 'empty', 'empty', 'empty');
		const meal = meals[0];
		if (!meal) {
			throw new Error('fixture index');
		}
		meal.time = '아침';
		expect(() => latestMealSlot(meals)).toThrow();
	});
});
