import type { FoodTag, Meal, MealItem, MealSlot, MealStatus, SlotBadge } from './types';

export function formatNum(n: number): string {
	return Number(n).toLocaleString('ko-KR');
}

export function hasMealPhoto(meal: Meal): boolean {
	return (
		meal.photos.length > 0 &&
		(meal.status === 'analyzed' ||
			meal.status === 'needs_confirmation' ||
			meal.status === 'queued' ||
			meal.status === 'failed' ||
			meal.status === 'budget_hold')
	);
}

// 계획 decisions.md '정정': 분석이 끝나기 전(대기·확인 필요·예산 보류)에는 음식 목록과 태그 정정을 막는다
export function isAnalysisPending(status: MealStatus): boolean {
	return status === 'queued' || status === 'needs_confirmation' || status === 'budget_hold';
}

/** 접힌 음식 목록 한 줄: '음식 3개 · 620kcal'. 계산 중인 항목은 개수만 따로 센다 */
export function foodListSummary(items: MealItem[]): string {
	const pending = items.filter((item) => item.pending).length;
	const base = `음식 ${items.length}개 · ${formatNum(sumReadyItems(items).kcal)}kcal`;
	return pending > 0 ? `${base} · 계산 중 ${pending}개` : base;
}

// 계획 decisions.md '입력': 식사 0~2장, 간식 0~4장
export function photoLimit(slot: MealSlot): number {
	return slot === 'snack' ? 4 : 2;
}

/** 이미 담은 장수와 새로 고른 장수로, 한도 안에서 앞에서부터 담을 장수를 돌려준다 */
export function acceptedPhotoCount(current: number, picked: number, limit: number): number {
	return Math.max(0, Math.min(picked, limit - current));
}

export interface Nutrition {
	kcal: number;
	carb: number;
	protein: number;
	fat: number;
}

function rawNutrition(item: MealItem): Nutrition {
	return {
		kcal: item.g * item.kcalPerG,
		carb: item.g * item.carbPerG,
		protein: item.g * item.protPerG,
		fat: item.g * item.fatPerG
	};
}

function roundNutrition(n: Nutrition): Nutrition {
	return {
		kcal: Math.round(n.kcal),
		carb: Math.round(n.carb),
		protein: Math.round(n.protein),
		fat: Math.round(n.fat)
	};
}

export function itemNutrition(item: MealItem): Nutrition {
	return roundNutrition(rawNutrition(item));
}

// g 을 고치면 g당 값(직접 고친 kcal 기준 포함)을 그대로 두고 양만 바꾼다
export function setItemGrams(item: MealItem, grams: number): MealItem {
	if (!(grams > 0)) {
		throw new Error(`grams must be > 0: ${grams}`);
	}
	return { ...item, g: grams };
}

// kcal 을 직접 고치면 탄단지도 같은 비율로 맞추고, 이후 g 수정은 새 g당 kcal 을 쓴다
export function setItemKcal(item: MealItem, kcal: number): MealItem {
	if (!(kcal >= 0)) {
		throw new Error(`kcal must be >= 0: ${kcal}`);
	}
	const current = item.g * item.kcalPerG;
	// 원래 0kcal 이면 비율을 낼 수 없어 탄단지는 그대로 둔다
	const ratio = current > 0 ? kcal / current : 1;
	return {
		...item,
		kcalPerG: kcal / item.g,
		carbPerG: item.carbPerG * ratio,
		protPerG: item.protPerG * ratio,
		fatPerG: item.fatPerG * ratio,
		kcalEdited: true
	};
}

// 계산 중인 추가 음식은 합계에서 뺀다
export function sumReadyItems(items: MealItem[]): Nutrition {
	return roundNutrition(
		items
			.filter((item) => !item.pending)
			.map(rawNutrition)
			.reduce(
				(sum, n) => ({
					kcal: sum.kcal + n.kcal,
					carb: sum.carb + n.carb,
					protein: sum.protein + n.protein,
					fat: sum.fat + n.fat
				}),
				{ kcal: 0, carb: 0, protein: 0, fat: 0 }
			)
	);
}

export function computeBreakfastKcal(items: MealItem[]): number {
	return sumReadyItems(items).kcal;
}

export function computeBreakfastProt(items: MealItem[]): number {
	return sumReadyItems(items).protein;
}

interface FoodEstimateRule {
	words: readonly string[];
	tag: FoodTag | null;
	perG: { kcal: number; carb: number; prot: number; fat: number };
}

// 프로토타입 전용 키워드 표. 실제 서비스는 추가 음식 묶음을 한 번의 분석 요청으로 계산한다
const FOOD_ESTIMATE_RULES: readonly FoodEstimateRule[] = [
	{
		words: ['계란', '달걀', '두부'],
		tag: '달걀/두부',
		perG: { kcal: 1.5, carb: 0.01, prot: 0.125, fat: 0.1 }
	},
	{ words: ['밥'], tag: '밥', perG: { kcal: 1.45, carb: 0.32, prot: 0.03, fat: 0.005 } },
	{
		words: ['우유', '요거트', '요구르트', '치즈'],
		tag: '유제품',
		perG: { kcal: 0.9, carb: 0.06, prot: 0.06, fat: 0.04 }
	},
	{ words: ['김치'], tag: null, perG: { kcal: 0.2, carb: 0.03, prot: 0.015, fat: 0.005 } }
];
const DEFAULT_ESTIMATE = { kcal: 1.45, carb: 0.15, prot: 0.08, fat: 0.05 };

export function estimateAddedFood(name: string): {
	tags: FoodTag[];
	perG: FoodEstimateRule['perG'];
} {
	const compact = name.replace(/\s+/g, '');
	const hits = FOOD_ESTIMATE_RULES.filter((rule) =>
		rule.words.some((word) => compact.includes(word))
	);
	return {
		tags: hits.flatMap((rule) => (rule.tag ? [rule.tag] : [])),
		perG: hits[0]?.perG ?? DEFAULT_ESTIMATE
	};
}

export function mealKcal(meal: Meal, items: MealItem[]): number {
	return meal.key === 'breakfast' ? computeBreakfastKcal(items) : meal.kcal;
}

export function mealProt(meal: Meal, items: MealItem[]): number {
	return meal.key === 'breakfast' ? computeBreakfastProt(items) : meal.protein;
}

export function mealStatusLabel(meal: Meal, items: MealItem[]): string {
	if (meal.status === 'empty') {
		return '미기록';
	}
	if (meal.status === 'queued') {
		return '분석 중';
	}
	if (meal.status === 'needs_confirmation') {
		return '확인 필요';
	}
	if (meal.status === 'failed') {
		return '분석 실패';
	}
	if (meal.status === 'budget_hold') {
		return '한도 대기';
	}
	return `${formatNum(mealKcal(meal, items))} kcal`;
}

export function mealScrimLabel(meal: Meal, items: MealItem[]): string {
	if (meal.status === 'analyzed') {
		return formatNum(mealKcal(meal, items));
	}
	if (meal.status === 'needs_confirmation') {
		return '확인';
	}
	if (meal.status === 'queued') {
		return '대기';
	}
	if (meal.status === 'failed') {
		return '실패';
	}
	if (meal.status === 'budget_hold') {
		return '한도';
	}
	return '미기록';
}

export function mealStatusKind(meal: Meal): 'done' | 'warn' | 'need' | 'err' {
	if (meal.status === 'analyzed') {
		return 'done';
	}
	if (meal.status === 'needs_confirmation' || meal.status === 'budget_hold') {
		return 'warn';
	}
	if (meal.status === 'queued') {
		return 'need';
	}
	if (meal.status === 'failed') {
		return 'err';
	}
	return 'done';
}

export function mealSubline(meal: Meal): string {
	const cmt = meal.comments.length > 0 ? ` · 댓글 ${meal.comments.length}` : '';
	if (meal.status === 'analyzed') {
		return `${meal.label} · ${meal.title}${cmt}`;
	}
	if (meal.status === 'needs_confirmation') {
		return `${meal.label} · 음식 사진 확인 필요${cmt}`;
	}
	if (meal.status === 'queued') {
		return `${meal.label} · 보통 15분 이내 완료${cmt}`;
	}
	if (meal.status === 'failed') {
		return `${meal.label} · 분석 실패 · 다시 시도해 주세요${cmt}`;
	}
	if (meal.status === 'budget_hold') {
		return `${meal.label} · 다음 달 1일부터 자동 재개${cmt}`;
	}
	return `${meal.label} · 기록 없음${cmt}`;
}

export function dayDotClass(meals: Meal[]): '' | 'is-warn' | 'is-off' {
	const warnStatuses: MealStatus[] = ['failed', 'budget_hold', 'needs_confirmation', 'queued'];
	if (meals.some((m) => warnStatuses.includes(m.status))) {
		return 'is-warn';
	}
	return meals.some((m) => m.status === 'analyzed') ? '' : 'is-off';
}

export function ringDash(ratio: number): string {
	const circumference = 2 * Math.PI * 21;
	if (!ratio || ratio <= 0) {
		return `0 ${circumference.toFixed(1)}`;
	}
	const clamped = Math.max(0.03, Math.min(1, ratio));
	return `${(circumference * clamped).toFixed(1)} ${circumference.toFixed(1)}`;
}

export function slotBadgeForMeal(meal: Meal, items: MealItem[]): SlotBadge {
	return {
		key: meal.key,
		label: meal.label,
		hasPhoto: hasMealPhoto(meal),
		img: meal.photos[0] ?? '',
		badge: mealScrimLabel(meal, items)
	};
}

// 방금 올린 식사는 시각이 '방금'이라 그날 어떤 기록보다 늦은 것으로 본다
const JUST_NOW = '방금';

function recordedMinutes(meal: Meal): number {
	if (meal.time === JUST_NOW) {
		return Number.POSITIVE_INFINITY;
	}
	const match = /^(\d{2}):(\d{2})$/.exec(meal.time);
	if (!match) {
		throw new Error(`식사 기록 시각 형식이 아닙니다: ${meal.key}`);
	}
	return Number(match[1]) * 60 + Number(match[2]);
}

/** 그날 가장 늦게 기록한 식사. 시각이 같으면 뒤 끼니, 기록이 하나도 없으면 null */
export function latestMealSlot(meals: readonly Meal[]): MealSlot | null {
	let latest: { key: MealSlot; minutes: number } | null = null;
	for (const meal of meals) {
		if (meal.status === 'empty') {
			continue;
		}
		const minutes = recordedMinutes(meal);
		if (latest === null || minutes >= latest.minutes) {
			latest = { key: meal.key, minutes };
		}
	}
	return latest?.key ?? null;
}
